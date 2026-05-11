/* ── Mock HTTP Interceptor ───────────────────────────────────────────────
 * Intercepts all HTTP requests and returns static mock data when
 * environment.useMockData is true. Supports mutable in-memory operations
 * (create/update/delete) and a live-simulation engine for monitoring.
 * ─────────────────────────────────────────────────────────────────────── */

import { HttpInterceptorFn, HttpRequest, HttpResponse, HttpEvent } from '@angular/common/http';
import { Observable } from 'rxjs';
import { of, delay } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  MOCK_USERS, MOCK_HANDLERS, TENANT_DATA, getDashboardSummary,
  MockWorkflowDef, MockScanner, MockScannerConfig, MockScanEvent,
  TenantStaticData,
} from '../data/mock-data';

/* ── Mutable per-tenant state (deep-cloned from static data at startup) ── */

interface TenantState {
  workflows: MockWorkflowDef[];
  scanners:  MockScanner[];
  configs:   Record<string, MockScannerConfig | null>;
  scanEvents: MockScanEvent[];
}

function cloneTenantData(d: TenantStaticData): TenantState {
  return {
    workflows:  JSON.parse(JSON.stringify(d.workflows)),
    scanners:   JSON.parse(JSON.stringify(d.scanners)),
    configs:    JSON.parse(JSON.stringify(d.configs)),
    scanEvents: JSON.parse(JSON.stringify(d.scanEvents)),
  };
}

const tenantStore = new Map<string, TenantState>();

function getStore(tenantId: string): TenantState {
  const key = tenantId.toLowerCase();
  if (!tenantStore.has(key)) {
    const src = TENANT_DATA[key];
    tenantStore.set(key, src ? cloneTenantData(src) : cloneTenantData(TENANT_DATA['sultanpur']));
  }
  return tenantStore.get(key)!;
}

/* ── Triggered scans (simulate Postman-style trigger from UI) ─────────── */

interface TriggeredScan {
  id:          number;
  tenantId:    string;
  scanner_id:  string;
  barcode:     string;
  weight:      number;
  length:      number;
  width:       number;
  height:      number;
  workflow_key: string;
  workflow_version: number;
  startedAt:   number;  // ms timestamp
  duration:    number;  // ms until COMPLETED
  finalLane:   string;
  executionSteps: string[];
}

let nextTrigId = 9000;
const triggeredScans: TriggeredScan[] = [];

function purgeOldTriggers(): void {
  const cutoff = Date.now() - 300_000; // keep for 5 minutes
  const idx = triggeredScans.findIndex(t => t.startedAt > cutoff);
  if (idx > 0) triggeredScans.splice(0, idx);
}

/* ── Live simulation (cyclic instances) ───────────────────────────────── */

// Per-tenant slot definitions
const SIM_SLOTS: Record<string, Array<{
  scanner_id:  string; barcode: string; weight: number;
  length: number; width: number; height: number;
  workflow_key: string; workflow_version: number;
  finalLane: string; steps: string[];
}>> = {
  sultanpur: [
    { scanner_id: 'SC-1', barcode: 'PKG-SDPN-LIVE1', weight: 8.5,  length: 40, width: 30, height: 25, workflow_key: 'weight-validation', workflow_version: 2, finalLane: 'Accept Lane', steps: ['Scan Package', 'Validate Measurements', 'Accept Lane'] },
    { scanner_id: 'SC-2', barcode: 'PKG-SDPN-LIVE2', weight: 3.2,  length: 20, width: 15, height: 10, workflow_key: 'dimension-check',   workflow_version: 1, finalLane: 'Accept Lane', steps: ['Scan Package', 'Validate Measurements', 'Accept Lane'] },
    { scanner_id: 'SC-3', barcode: 'PKG-SDPN-LIVE3', weight: 18.7, length: 60, width: 50, height: 40, workflow_key: 'barcode-routing',   workflow_version: 1, finalLane: 'Standard Lane', steps: ['Read Barcode', 'Decode Routing', 'Standard Lane'] },
  ],
  amta: [
    { scanner_id: 'SC-1', barcode: 'PKG-AMTA-LIVE1', weight: 5.1,  length: 30, width: 20, height: 15, workflow_key: 'weight-validation', workflow_version: 1, finalLane: 'Accept Lane', steps: ['Scan Package', 'Validate Measurements', 'Accept Lane'] },
    { scanner_id: 'SC-2', barcode: 'PKG-AMTA-LIVE2', weight: 9.3,  length: 45, width: 35, height: 25, workflow_key: 'quality-gate',      workflow_version: 2, finalLane: 'Pass Lane', steps: ['Inspect Package', 'Check Weight', 'Verify Dimensions', 'Pass Lane'] },
    { scanner_id: 'SC-4', barcode: 'PKG-AMTA-LIVE3', weight: 22.4, length: 70, width: 60, height: 50, workflow_key: 'dimension-check',   workflow_version: 1, finalLane: 'Accept Lane', steps: ['Scan Package', 'Validate Measurements', 'Accept Lane'] },
  ],
  meril: [
    { scanner_id: 'SC-1', barcode: 'PKG-MERL-LIVE1', weight: 4.8,  length: 25, width: 20, height: 12, workflow_key: 'weight-validation', workflow_version: 1, finalLane: 'Accept Lane', steps: ['Scan Package', 'Validate Measurements', 'Accept Lane'] },
    { scanner_id: 'SC-2', barcode: 'PKG-MERL-LIVE2', weight: 6.5,  length: 35, width: 25, height: 18, workflow_key: 'barcode-routing',   workflow_version: 2, finalLane: 'Express Lane', steps: ['Read Barcode', 'Decode Routing', 'Express Lane'] },
    { scanner_id: 'SC-3', barcode: 'PKG-MERL-LIVE3', weight: 11.2, length: 50, width: 40, height: 30, workflow_key: 'container-sorting', workflow_version: 1, finalLane: 'Standard Lane', steps: ['Read Barcode', 'Decode Routing', 'Standard Lane'] },
  ],
};

function getDefaultSlots(tenantId: string) {
  return SIM_SLOTS[tenantId] ?? SIM_SLOTS['sultanpur'];
}

const CYCLE_MS    = 120_000; // 120 s per full cycle
const RUNNING_MS  = 90_000;  // 90 s running, then 30 s "completed cooling"
const STAGGER_MS  = 40_000;  // stagger between slots

function getSimInstances(tenantId: string): object[] {
  purgeOldTriggers();
  const slots   = getDefaultSlots(tenantId);
  const baseId  = (tenantId.charCodeAt(0) * 7 + tenantId.charCodeAt(1)) % 1000 + 500;
  const nowMs   = Date.now();
  const results = slots.map((slot, i) => {
    const offset     = i * STAGGER_MS;
    const phase      = (nowMs + offset) % CYCLE_MS;
    const isRunning  = phase < RUNNING_MS;
    const startedMs  = nowMs - phase;
    const completedMs = startedMs + RUNNING_MS;

    const id = baseId + i;
    const phaseSecs = Math.floor(phase / 1000);
    const totalSteps = slot.steps.length - 1; // excluding lane step
    const stepIdx = isRunning
      ? Math.min(Math.floor((phaseSecs / (RUNNING_MS / 1000)) * totalSteps), totalSteps - 1)
      : totalSteps - 1;

    const executedSteps = slot.steps.slice(0, stepIdx + 1);
    const executionPath = isRunning
      ? executedSteps.join('→')
      : slot.steps.join('→');
    const nextStep = isRunning && stepIdx < totalSteps - 1 ? slot.steps[stepIdx + 1] : null;

    return {
      id, definitionId: 1,
      status:       isRunning ? 'RUNNING' : 'COMPLETED',
      startedAt:    new Date(startedMs).toISOString(),
      completedAt:  isRunning ? null : new Date(completedMs).toISOString(),
      variablesJson: {
        scanner_id:    slot.scanner_id,
        barcode:       slot.barcode,
        weight:        slot.weight,
        length:        slot.length,
        width:         slot.width,
        height:        slot.height,
        executionPath,
        nextStep:      isRunning ? nextStep : null,
        finalLane:     isRunning ? null : slot.finalLane,
        lane_name:     isRunning ? null : slot.finalLane,
      },
    };
  });

  // Add triggered scans for this tenant
  const nowMs2 = Date.now();
  const trigInsts = triggeredScans
    .filter(t => t.tenantId === tenantId)
    .map(t => {
      const elapsed    = nowMs2 - t.startedAt;
      const isRunning  = elapsed < t.duration;
      const totalSteps = t.executionSteps.length - 1;
      const stepIdx    = isRunning
        ? Math.min(Math.floor((elapsed / t.duration) * totalSteps), totalSteps - 1)
        : totalSteps - 1;
      const executedSteps = t.executionSteps.slice(0, stepIdx + 1);
      const executionPath = isRunning
        ? executedSteps.join('→')
        : t.executionSteps.join('→');
      const nextStep = isRunning && stepIdx < totalSteps - 1 ? t.executionSteps[stepIdx + 1] : null;

      return {
        id: t.id, definitionId: 1,
        status:       isRunning ? 'RUNNING' : 'COMPLETED',
        startedAt:    new Date(t.startedAt).toISOString(),
        completedAt:  isRunning ? null : new Date(t.startedAt + t.duration).toISOString(),
        variablesJson: {
          scanner_id:    t.scanner_id,
          barcode:       t.barcode,
          weight:        t.weight,
          length:        t.length,
          width:         t.width,
          height:        t.height,
          executionPath,
          nextStep:      isRunning ? nextStep : null,
          finalLane:     isRunning ? null : t.finalLane,
          lane_name:     isRunning ? null : t.finalLane,
        },
      };
    });

  return [...results, ...trigInsts];
}

function getSimInstance(tenantId: string, id: number): object | null {
  const all = getSimInstances(tenantId);
  return (all as Array<{ id: number }>).find(i => i.id === id) ?? null;
}

/* ── Build instance from scan event (for detail panel) ────────────────── */

function instanceFromScanEvent(ev: MockScanEvent): object {
  return {
    id:            ev.instance_id,
    definitionId:  1,
    status:        ev.execution_status,
    startedAt:     ev.scanned_at,
    completedAt:   ev.scanned_at,
    variablesJson: {
      scanner_id:    ev.scanner_id,
      barcode:       ev.barcode,
      weight:        ev.weight,
      length:        ev.length,
      width:         ev.width,
      height:        ev.height,
      executionPath: ev.execution_path ?? '',
      finalLane:     ev.lane_name ?? null,
      lane_name:     ev.lane_name ?? null,
      failReason:    ev.fail_reason ?? null,
    },
  };
}

/* ── Helpers ─────────────────────────────────────────────────────────── */

const SESSION_KEY = 'wos-instance-session';

function getTenantId(): string {
  try {
    const raw = sessionStorage.getItem(SESSION_KEY);
    if (!raw) return 'sultanpur';
    const parsed = JSON.parse(raw) as { tenantId?: string };
    return (parsed.tenantId ?? 'sultanpur').toLowerCase();
  } catch {
    return 'sultanpur';
  }
}

function ok<T>(data: T): Observable<HttpEvent<unknown>> {
  return of(new HttpResponse<unknown>({ status: 200, body: { success: true, data } }));
}

function err(status: number, message: string): Observable<HttpEvent<unknown>> {
  return of(new HttpResponse<unknown>({ status, body: { success: false, message } }));
}

function matchPath(url: string, pattern: RegExp): RegExpMatchArray | null {
  try { return new URL(url).pathname.match(pattern); } catch { return url.match(pattern); }
}

function getPathname(url: string): string {
  try { return new URL(url).pathname; } catch { return url; }
}

/* ── Main interceptor ────────────────────────────────────────────────── */

export const mockInterceptor: HttpInterceptorFn = (req, next) => {
  if (!environment.useMockData) return next(req);

  const url    = req.url;
  const method = req.method.toUpperCase();
  const tenant = getTenantId();
  const store  = getStore(tenant);
  const path   = getPathname(url);

  const DELAY_MS = 300; // simulate network latency

  /* ── Auth: POST /mock/v1/auth/login ─────────────────────────────── */
  if (url.includes('/mock/v1/auth/login') || url.includes('mock/v1/auth/login')) {
    const body = req.body as { username?: string } | null;
    const username = (body?.username ?? '').toLowerCase().trim();
    const user = MOCK_USERS[username];
    if (!user) return err(404, `No user found for "${username}".`).pipe(delay(DELAY_MS));
    return ok({ username: user.username, role: user.role, instances: user.instances }).pipe(delay(DELAY_MS));
  }

  /* ── Dashboard summary ───────────────────────────────────────────── */
  if (method === 'GET' && path.includes('/dashboard/summary')) {
    return ok(getDashboardSummary(tenant)).pipe(delay(DELAY_MS));
  }

  /* ── Handlers ────────────────────────────────────────────────────── */
  if (method === 'GET' && path.includes('/handlers')) {
    return of(new HttpResponse({ status: 200, body: { data: MOCK_HANDLERS, timestamp: new Date().toISOString() } })).pipe(delay(DELAY_MS));
  }

  /* ── Simulate scan trigger ───────────────────────────────────────── */
  if (method === 'POST' && path.includes('/simulate/scan')) {
    const body = req.body as Partial<TriggeredScan> | null;
    const slots = getDefaultSlots(tenant);
    const slot = slots[nextTrigId % slots.length];
    const suffix = String(nextTrigId).padStart(5, '0');
    const pfx = tenant === 'sultanpur' ? 'SDPN' : tenant === 'amta' ? 'AMTA' : 'MERL';
    const trig: TriggeredScan = {
      id:            nextTrigId++,
      tenantId:      tenant,
      scanner_id:    (body?.scanner_id as string | undefined) ?? slot.scanner_id,
      barcode:       `PKG-${pfx}-TRIG${suffix}`,
      weight:        slot.weight,
      length:        slot.length,
      width:         slot.width,
      height:        slot.height,
      workflow_key:  slot.workflow_key,
      workflow_version: slot.workflow_version,
      startedAt:     Date.now(),
      duration:      20_000, // 20 s until completed
      finalLane:     slot.finalLane,
      executionSteps: slot.steps,
    };
    triggeredScans.push(trig);
    return ok({ message: 'Scan triggered', instanceId: trig.id }).pipe(delay(DELAY_MS));
  }

  /* ── Workflow instances ──────────────────────────────────────────── */

  // GET /api/v1/instances/{id}
  const instanceById = matchPath(url, /\/instances\/(\d+)(?:\/|$)/);
  if (instanceById && method === 'GET') {
    const id = parseInt(instanceById[1], 10);
    // Check sim instances first
    const sim = getSimInstance(tenant, id);
    if (sim) return ok(sim).pipe(delay(200));
    // Fall back to scan event
    const ev = store.scanEvents.find(e => e.instance_id === id);
    if (ev) return ok(instanceFromScanEvent(ev)).pipe(delay(200));
    return err(404, `Instance ${id} not found`).pipe(delay(DELAY_MS));
  }

  // GET /api/v1/instances
  if (method === 'GET' && path.match(/\/instances\/?(\?|$)/)) {
    const all = getSimInstances(tenant);
    return ok(all).pipe(delay(DELAY_MS));
  }

  /* ── Scan events ─────────────────────────────────────────────────── */
  if (method === 'GET' && path.includes('/scan-events')) {
    const params    = new URLSearchParams(url.split('?')[1] ?? '');
    const page      = parseInt(params.get('page') ?? '0', 10);
    const size      = parseInt(params.get('size') ?? '20', 10);
    const queryStr  = (params.get('scanner_id') ?? params.get('barcode') ?? params.get('query') ?? '').toLowerCase();

    // Add completed triggered scans to history
    const now      = Date.now();
    const trigEvts: MockScanEvent[] = triggeredScans
      .filter(t => t.tenantId === tenant && now - t.startedAt >= t.duration)
      .map(t => ({
        id:               t.id,
        instance_id:      t.id,
        scanner_id:       t.scanner_id,
        barcode:          t.barcode,
        weight:           t.weight,
        length:           t.length,
        width:            t.width,
        height:           t.height,
        workflow_key:     t.workflow_key,
        workflow_version: t.workflow_version,
        execution_status: 'COMPLETED' as const,
        lane_name:        t.finalLane,
        execution_path:   t.executionSteps.join('→'),
        scanned_at:       new Date(t.startedAt).toISOString(),
      }));

    let all = [...store.scanEvents, ...trigEvts]
      .sort((a, b) => new Date(b.scanned_at).getTime() - new Date(a.scanned_at).getTime());

    if (queryStr) {
      all = all.filter(e =>
        e.scanner_id.toLowerCase().includes(queryStr) ||
        e.barcode.toLowerCase().includes(queryStr),
      );
    }

    const totalElements = all.length;
    const totalPages    = Math.max(1, Math.ceil(totalElements / size));
    const content       = all.slice(page * size, page * size + size);

    return ok({ content, totalElements, totalPages, number: page, size }).pipe(delay(DELAY_MS));
  }

  /* ── Workflows ───────────────────────────────────────────────────── */

  // GET /api/v1/workflows/{key}/versions/{version} — specific version
  const wfByKeyVersion = matchPath(url, /\/workflows\/([^/]+)\/versions\/(\d+)/);
  if (wfByKeyVersion && method === 'GET') {
    const [, key, ver] = wfByKeyVersion;
    const wf = store.workflows.find(w => w.workflow_key === key && w.version === parseInt(ver, 10));
    if (!wf) return err(404, `Workflow ${key} v${ver} not found`).pipe(delay(DELAY_MS));
    return ok(wf).pipe(delay(DELAY_MS));
  }

  // PATCH /api/v1/workflows/{key}/versions/{version}:setActive
  const setActive = matchPath(url, /\/workflows\/([^/]+)\/versions\/(\d+):setActive/);
  if (setActive && method === 'PATCH') {
    const [, key, ver] = setActive;
    const body = req.body as { is_active?: boolean } | null;
    const wf = store.workflows.find(w => w.workflow_key === key && w.version === parseInt(ver, 10));
    if (!wf) return err(404, `Workflow not found`).pipe(delay(DELAY_MS));
    wf.is_active = body?.is_active ?? wf.is_active;
    wf.updated_at = new Date().toISOString();
    return ok(wf).pipe(delay(DELAY_MS));
  }

  // DELETE /api/v1/workflows/{key}/versions/{version}
  const wfDelete = matchPath(url, /\/workflows\/([^/]+)\/versions\/(\d+)$/);
  if (wfDelete && method === 'DELETE') {
    const [, key, ver] = wfDelete;
    const idx = store.workflows.findIndex(w => w.workflow_key === key && w.version === parseInt(ver, 10));
    if (idx !== -1) store.workflows.splice(idx, 1);
    return ok(null).pipe(delay(DELAY_MS));
  }

  // GET /api/v1/workflows?workflowKey=X
  // GET /api/v1/workflows (list all)
  // POST /api/v1/workflows (deploy)
  if (path.match(/\/workflows\/?(\?|$)/) || path.includes('/workflows')) {
    if (method === 'POST') {
      const body = req.body as Partial<MockWorkflowDef> | null;
      if (!body?.workflow_key) return err(400, 'workflow_key is required').pipe(delay(DELAY_MS));
      const existing = store.workflows.filter(w => w.workflow_key === body.workflow_key);
      const version  = existing.length > 0 ? Math.max(...existing.map(w => w.version)) + 1 : 1;
      const newWf: MockWorkflowDef = {
        workflow_key: body.workflow_key,
        version,
        is_active:    false,
        description:  body.description ?? '',
        bpmn_xml:     body.bpmn_xml ?? '',
        created_at:   new Date().toISOString(),
        updated_at:   new Date().toISOString(),
      };
      store.workflows.push(newWf);
      return ok(newWf).pipe(delay(DELAY_MS));
    }

    const params     = new URLSearchParams(url.split('?')[1] ?? '');
    const filterKey  = params.get('workflowKey');
    const workflows  = filterKey
      ? store.workflows.filter(w => w.workflow_key === filterKey)
      : store.workflows;
    return ok(workflows).pipe(delay(DELAY_MS));
  }

  /* ── Scanners ────────────────────────────────────────────────────── */

  // POST /api/v1/scanners/{id}:activate
  const activate = matchPath(url, /\/scanners\/([^/]+):activate/);
  if (activate && method === 'POST') {
    const [, scannerId] = activate;
    const body = req.body as { workflow_key?: string; version?: number; activate?: boolean } | null;
    if (body?.activate) {
      store.configs[scannerId] = {
        scanner_plc_id: scannerId,
        workflow_key:   body.workflow_key ?? '',
        version:        body.version ?? 1,
        status:         true,
        created_at:     new Date().toISOString(),
      };
    } else {
      store.configs[scannerId] = null;
    }
    return ok({
      scanner_id:   scannerId,
      workflow_key: body?.workflow_key ?? '',
      version:      body?.version ?? 1,
      is_active:    body?.activate ?? false,
      message:      body?.activate ? 'Workflow assigned to scanner.' : 'Workflow removed from scanner.',
    }).pipe(delay(DELAY_MS));
  }

  // GET /api/v1/scanners/{id}/config
  const scannerConfig = matchPath(url, /\/scanners\/([^/]+)\/config/);
  if (scannerConfig && method === 'GET') {
    const [, scannerId] = scannerConfig;
    const cfg = store.configs[scannerId];
    if (!cfg) return err(404, `No config for scanner ${scannerId}`).pipe(delay(DELAY_MS));
    return ok(cfg).pipe(delay(DELAY_MS));
  }

  // GET /api/v1/scanners/{id}
  const scannerById = matchPath(url, /\/scanners\/([^/]+)$/);
  if (scannerById && method === 'GET') {
    const [, scannerId] = scannerById;
    const sc = store.scanners.find(s => s.scanner_id === scannerId);
    if (!sc) return err(404, `Scanner ${scannerId} not found`).pipe(delay(DELAY_MS));
    return ok(sc).pipe(delay(DELAY_MS));
  }

  // GET /api/v1/scanners  |  POST /api/v1/scanners
  if (path.match(/\/scanners\/?(\?|$)/)) {
    if (method === 'GET') {
      return ok(store.scanners).pipe(delay(DELAY_MS));
    }
    if (method === 'POST') {
      const body = req.body as { scanner_id?: string } | null;
      const newId = body?.scanner_id ?? `SC-${store.scanners.length + 1}`;
      if (store.scanners.some(s => s.scanner_id === newId)) {
        return err(409, `Scanner ${newId} already exists`).pipe(delay(DELAY_MS));
      }
      const newScanner: MockScanner = { scanner_id: newId, status: true };
      store.scanners.push(newScanner);
      store.configs[newId] = null;
      return ok(newScanner).pipe(delay(DELAY_MS));
    }
  }

  // Pass through any unmatched request
  return next(req);
};
