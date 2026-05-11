import {
  Component, inject, signal, computed,
  OnInit, OnDestroy, ChangeDetectorRef,
} from '@angular/core';
import { CommonModule, JsonPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  MonitoringApiService,
  WorkflowInstanceDto,
  ScanEventDto,
  InstanceVariables,
} from '../../core/api/monitoring-api.service';
import { InstanceService } from '../../core/services/instance.service';
import { SimulatorService } from '../../core/services/simulator.service';
import { ToastService } from '../../core/services/toast.service';

/* ── Helpers ──────────────────────────────────────────────────── */
function parseVars(raw: unknown): InstanceVariables {
  if (!raw) return {};
  if (typeof raw === 'object') return raw as InstanceVariables;
  try { return JSON.parse(raw as string); } catch { return {}; }
}

function splitPath(p?: string): string[] {
  if (!p) return [];
  return p.split(/[→>]/).map(s => s.trim()).filter(Boolean);
}

function normalizeName(s: string | null | undefined): string {
  return (s ?? '').toLowerCase().replace(/\s+/g, '');
}

const HISTORY_PAGE_SIZE = 20;

/* ── Types ────────────────────────────────────────────────────── */
export type TabView       = 'live' | 'history';
export type HistoryFilter = 'ALL' | 'COMPLETED' | 'FAILED';

export interface LiveInstance {
  dto:     WorkflowInstanceDto;
  vars:    InstanceVariables;
  steps:   string[];
  elapsed: number;
  pulse:   boolean;
}

/* ── Component ────────────────────────────────────────────────── */
@Component({
  selector:    'app-monitoring',
  standalone:  true,
  imports:     [CommonModule, FormsModule, JsonPipe],
  templateUrl: './monitoring.html',
  styleUrl:    './monitoring.scss',
})
export class Monitoring implements OnInit, OnDestroy {

  private api = inject(MonitoringApiService);
  private cdr = inject(ChangeDetectorRef);
  private instanceService = inject(InstanceService);
  private simulator = inject(SimulatorService);
  private toast = inject(ToastService);

  /* ── Role-based access ────────────────────────────────────── */
  readonly isOperator   = this.instanceService.isOperator;
  readonly mockEnabled  = this.simulator.isEnabled;
  simulatingTrigger     = signal(false);

  /* ── Tabs ─────────────────────────────────────────────────── */
  activeTab     = signal<TabView>('live');
  historyFilter = signal<HistoryFilter>('ALL');
  searchQuery   = signal('');

  /* ── Selection ────────────────────────────────────────────── */
  selectedId     = signal<number | null>(null);
  selectedSource = signal<'live' | 'history'>('live');
  private userHasSelected = false;

  /* ── Variables panel — CLOSED by default ─────────────────── */
  expandedRaw      = signal(false);
  copiedVars       = signal(false);
  refreshingDetail = signal(false);

  /* ── Step tooltip (position:fixed — escapes all overflow containers) ── */
  activeStepTooltip: {
    top: number; left: number;
    title: string; reason?: string;
    isFail: boolean; isRunning: boolean;
  } | null = null;

  /* ── Live instances ───────────────────────────────────────── */
  instances   = signal<LiveInstance[]>([]);
  loadingLive = signal(true);
  liveError   = signal<string | null>(null);

  /* ── History ──────────────────────────────────────────────── */
  allScanEvents  = signal<ScanEventDto[]>([]);
  loadingHistory = signal(false);
  historySearch  = signal('');
  displayPage    = signal(0);
  historyDetail  = signal<LiveInstance | null>(null);
  loadingHDetail = signal(false);

  /* ── Stat counts ──────────────────────────────────────────── */
  runningCount = computed(() =>
    this.instances().filter(i => i.dto.status === 'RUNNING').length
  );

  /**
   * COMPLETED = engine ran to end (process finished — lane assigned).
   * This is the NORMAL outcome regardless of which lane.
   */
  completedCount = computed(() =>
    this.allScanEvents().filter(e => e.execution_status === 'COMPLETED').length
  );

  /**
   * FAILED = engine itself crashed/timed-out (not a lane diversion — an error).
   */
  failedCount = computed(() =>
    this.allScanEvents().filter(e => e.execution_status === 'FAILED').length
  );

  totalHistoryCount = computed(() => this.allScanEvents().length);

  /* ── Per-chip counts (respect active search) ──────────────── */
  private searchMatchedEvents = computed(() => {
    const q = this.historySearch().trim().toLowerCase();
    if (!q) return this.allScanEvents();
    return this.allScanEvents().filter(e =>
      (e.scanner_id ?? '').toLowerCase().includes(q) ||
      (e.barcode    ?? '').toLowerCase().includes(q)
    );
  });

  filteredTotal     = computed(() => this.searchMatchedEvents().length);
  filteredCompleted = computed(() => this.searchMatchedEvents().filter(e => e.execution_status === 'COMPLETED').length);
  filteredFailed    = computed(() => this.searchMatchedEvents().filter(e => e.execution_status === 'FAILED').length);

  /* ── Full filtered + paginated list ──────────────────────── */
  private allFilteredEvents = computed(() => {
    const q = this.historySearch().trim().toLowerCase();
    const f = this.historyFilter();
    return this.allScanEvents().filter(e => {
      const matchesSearch = !q ||
        (e.scanner_id ?? '').toLowerCase().includes(q) ||
        (e.barcode    ?? '').toLowerCase().includes(q);
      const matchesStatus = f === 'ALL' || e.execution_status === f;
      return matchesSearch && matchesStatus;
    });
  });

  historyTotal  = computed(() => this.allFilteredEvents().length);
  historyPages  = computed(() => Math.max(1, Math.ceil(this.historyTotal() / HISTORY_PAGE_SIZE)));

  filteredScanEvents = computed(() => {
    const page  = this.displayPage();
    const start = page * HISTORY_PAGE_SIZE;
    return this.allFilteredEvents().slice(start, start + HISTORY_PAGE_SIZE);
  });

  /* ── Running instances list ───────────────────────────────── */
  runningInstances = computed(() => {
    const q = this.searchQuery().toLowerCase();
    return this.instances()
      .filter(i => i.dto.status === 'RUNNING')
      .filter(i => !q ||
        (i.vars.scanner_id ?? '').toLowerCase().includes(q) ||
        (i.vars.barcode    ?? '').toLowerCase().includes(q) ||
        String(i.dto.id).includes(q))
      .sort((a, b) => new Date(b.dto.startedAt).getTime() - new Date(a.dto.startedAt).getTime());
  });

  /* ── Detail panel content ─────────────────────────────────── */
  selectedInstance = computed(() => {
    if (this.activeTab() === 'history') return this.historyDetail();
    return this.instances().find(i => i.dto.id === this.selectedId()) ?? null;
  });

  /* ── Polling handles ──────────────────────────────────────── */
  private tickerHandle:    ReturnType<typeof setInterval> | null = null;
  private listPollHandle:  ReturnType<typeof setInterval> | null = null;
  private instancePollMap: Map<number, ReturnType<typeof setInterval>> = new Map();

  /* ── Lifecycle ────────────────────────────────────────────── */
  ngOnInit(): void {
    this.loadLive();
    this.loadHistory();
    this.startTicker();
    this.listPollHandle = setInterval(() => this.refreshList(), 5_000);
  }

  ngOnDestroy(): void {
    if (this.tickerHandle)   clearInterval(this.tickerHandle);
    if (this.listPollHandle) clearInterval(this.listPollHandle);
    this.instancePollMap.forEach(h => clearInterval(h));
    this.instancePollMap.clear();
  }

  /* ── Live load ────────────────────────────────────────────── */
  loadLive(): void {
    this.loadingLive.set(true);
    this.liveError.set(null);
    this.api.listInstances().subscribe({
      next: dtos => {
        const live = dtos.map(d => this.toLive(d));
        this.instances.set(live);
        this.loadingLive.set(false);
        live.filter(i => i.dto.status === 'RUNNING').forEach(i => this.startInstancePoll(i.dto.id));
        this.maybeAutoSelect(live);
      },
      error: err => {
        this.liveError.set(err?.error?.message ?? err?.message ?? 'Failed to load instances.');
        this.loadingLive.set(false);
      },
    });
  }

  private maybeAutoSelect(live: LiveInstance[]): void {
    if (this.userHasSelected || this.activeTab() !== 'live') return;
    const sorted = [...live].sort((a, b) =>
      new Date(b.dto.startedAt).getTime() - new Date(a.dto.startedAt).getTime());
    const pick = sorted.find(i => i.dto.status === 'RUNNING') ?? sorted[0] ?? null;
    if (pick) this.selectedId.set(pick.dto.id);
  }

  refreshLiveList(): void {
    this.loadingLive.set(true);
    this.api.listInstances().subscribe({
      next: dtos => {
        const current    = this.instances();
        const currentMap = new Map(current.map(i => [i.dto.id, i]));
        const merged: LiveInstance[] = dtos.map(d => {
          const existing = currentMap.get(d.id);
          if (!existing) {
            if (d.status === 'RUNNING') {
              this.startInstancePoll(d.id);
              if (!this.userHasSelected && this.activeTab() === 'live') this.selectedId.set(d.id);
            }
            return this.toLive(d);
          }
          if (existing.dto.status !== d.status) {
            if (d.status !== 'RUNNING') {
              this.stopInstancePoll(d.id);
              if (existing.dto.status === 'RUNNING') this.loadHistory();
            }
            if (d.status === 'RUNNING') this.startInstancePoll(d.id);
            return this.toLive(d);
          }
          return existing;
        });
        this.instances.set(merged);
        this.loadingLive.set(false);
        this.cdr.markForCheck();
      },
      error: () => this.loadingLive.set(false),
    });
  }

  private refreshList(): void {
    this.api.listInstances().subscribe({
      next: dtos => {
        const current    = this.instances();
        const currentMap = new Map(current.map(i => [i.dto.id, i]));
        const merged: LiveInstance[] = dtos.map(d => {
          const existing = currentMap.get(d.id);
          if (!existing) {
            if (d.status === 'RUNNING') {
              this.startInstancePoll(d.id);
              if (!this.userHasSelected && this.activeTab() === 'live') this.selectedId.set(d.id);
            }
            return this.toLive(d);
          }
          if (existing.dto.status !== d.status) {
            if (d.status !== 'RUNNING') {
              this.stopInstancePoll(d.id);
              if (existing.dto.status === 'RUNNING') this.loadHistory();
            }
            if (d.status === 'RUNNING') this.startInstancePoll(d.id);
            return this.toLive(d);
          }
          return existing;
        });
        this.instances.set(merged);
        this.cdr.markForCheck();
      },
    });
  }

  private startInstancePoll(id: number): void {
    if (this.instancePollMap.has(id)) return;
    const h = setInterval(() => this.pollOne(id), 3_000);
    this.instancePollMap.set(id, h);
  }

  private stopInstancePoll(id: number): void {
    const h = this.instancePollMap.get(id);
    if (h) { clearInterval(h); this.instancePollMap.delete(id); }
  }

  private pollOne(id: number): void {
    this.api.getInstance(id).subscribe({
      next: dto => {
        this.instances.update(list => list.map(i => {
          if (i.dto.id !== id) return i;
          if (dto.status !== 'RUNNING') {
            this.stopInstancePoll(id);
            if (i.dto.status === 'RUNNING') this.loadHistory();
          }
          return this.toLive(dto);
        }));
        this.cdr.markForCheck();
      },
    });
  }

  refreshDetail(): void {
    const id = this.selectedId();
    if (id == null) return;
    this.refreshingDetail.set(true);
    this.api.getInstance(id).subscribe({
      next: dto => {
        if (this.activeTab() === 'history') {
          this.historyDetail.set(this.toLive(dto));
        } else {
          this.instances.update(list =>
            list.map(i => i.dto.id === id ? this.toLive(dto) : i));
          this.cdr.markForCheck();
        }
        this.refreshingDetail.set(false);
      },
      error: () => this.refreshingDetail.set(false),
    });
  }

  private startTicker(): void {
    this.tickerHandle = setInterval(() => {
      this.instances.update(list =>
        list.map(i => i.dto.status === 'RUNNING'
          ? { ...i, elapsed: this.calcElapsed(i.dto.startedAt, null) }
          : i));
      const hd = this.historyDetail();
      if (hd?.dto.status === 'RUNNING')
        this.historyDetail.set({ ...hd, elapsed: this.calcElapsed(hd.dto.startedAt, null) });
    }, 1_000);
  }

  loadHistory(): void {
    this.loadingHistory.set(true);
    this.fetchAllPages(0, []);
  }

  private fetchAllPages(page: number, accumulated: ScanEventDto[]): void {
    this.api.listScanEvents(page, 20).subscribe({
      next: pg => {
        const all = [...accumulated, ...pg.content];
        if (pg.number < pg.totalPages - 1) {
          this.fetchAllPages(page + 1, all);
        } else {
          this.allScanEvents.set(all);
          this.displayPage.set(0);
          this.loadingHistory.set(false);
        }
      },
      error: () => this.loadingHistory.set(false),
    });
  }

  selectHistoryEvent(ev: ScanEventDto): void {
    this.userHasSelected = true;
    this.selectedId.set(ev.instance_id);
    this.selectedSource.set('history');
    this.historyDetail.set(null);
    this.loadingHDetail.set(true);
    this.expandedRaw.set(false);
    this.api.getInstance(ev.instance_id).subscribe({
      next: dto => {
        this.historyDetail.set(this.toLive(dto));
        this.loadingHDetail.set(false);
      },
      error: () => {
        this.historyDetail.set(this.scanEventToLive(ev));
        this.loadingHDetail.set(false);
      },
    });
  }

  private scanEventToLive(ev: ScanEventDto): LiveInstance {
    const dto: WorkflowInstanceDto = {
      id: ev.instance_id, definitionId: 0,
      status:        ev.execution_status as WorkflowInstanceDto['status'],
      startedAt:     ev.scanned_at,
      completedAt:   ev.scanned_at,
      variablesJson: ev.variables_json ? JSON.parse(ev.variables_json) : {
        scanner_id: ev.scanner_id, barcode: ev.barcode,
        weight: ev.weight, length: ev.length, width: ev.width, height: ev.height,
        finalLane: ev.lane_name, failReason: ev.fail_reason,
        executionPath: ev.execution_path,
      },
    };
    return this.toLive(dto);
  }

  private toLive(dto: WorkflowInstanceDto): LiveInstance {
    const vars    = parseVars(dto.variablesJson);
    const steps   = splitPath(vars.executionPath);
    const elapsed = this.calcElapsed(dto.startedAt, dto.completedAt);
    return { dto, vars, steps, elapsed, pulse: false };
  }

  private calcElapsed(startedAt: string, completedAt: string | null): number {
    return Math.max(0, Math.floor((
      (completedAt ? new Date(completedAt) : new Date()).getTime() - new Date(startedAt).getTime()
    ) / 1_000));
  }

  isInvalidStep(step: string): boolean {
    return step.toLowerCase().includes('invalid');
  }

  isFinalLaneStep(step: string, vars: InstanceVariables | null): boolean {
    if (!vars) return false;
    const lane = vars.finalLane ?? vars.lane_name;
    if (!lane) return false;
    return normalizeName(step) === normalizeName(lane);
  }

  /* ── UI actions ───────────────────────────────────────────── */
  selectInstance(id: number): void {
    this.userHasSelected = true;
    this.selectedId.set(id);
    this.selectedSource.set('live');
    this.historyDetail.set(null);
    this.expandedRaw.set(false);
  }

  closeDetail(): void {
    this.userHasSelected = false;
    this.selectedId.set(null);
    this.historyDetail.set(null);
  }

  goToHistory(filter: HistoryFilter = 'ALL'): void {
    this.historyFilter.set(filter);
    this.activeTab.set('history');
    this.userHasSelected = false;
    this.selectedId.set(null);
    this.historyDetail.set(null);
    this.expandedRaw.set(false);
    this.displayPage.set(0);
  }

  setTab(t: TabView): void {
    this.activeTab.set(t);
    this.userHasSelected = false;
    this.selectedId.set(null);
    this.historyDetail.set(null);
    this.expandedRaw.set(false);
    this.displayPage.set(0);
    if (t === 'live') {
      setTimeout(() => this.maybeAutoSelect(this.instances()), 0);
    }
  }

  setHistoryFilter(f: HistoryFilter): void {
    this.historyFilter.set(f);
    this.displayPage.set(0);
  }

  onHistorySearchChange(value: string): void {
    this.historySearch.set(value);
    this.displayPage.set(0);
  }

  toggleRaw(): void { this.expandedRaw.update(v => !v); }

  resetHistorySearch(): void {
    this.historySearch.set('');
    this.historyFilter.set('ALL');
    this.displayPage.set(0);
  }

  async copyVars(): Promise<void> {
    const inst = this.selectedInstance();
    if (!inst) return;
    try {
      await navigator.clipboard.writeText(JSON.stringify(inst.vars, null, 2));
      this.copiedVars.set(true);
      setTimeout(() => this.copiedVars.set(false), 2_000);
    } catch { /* ignore */ }
  }

  historyPrev(): void {
    if (this.displayPage() > 0) this.displayPage.update(p => p - 1);
  }
  historyNext(): void {
    if (this.displayPage() < this.historyPages() - 1) this.displayPage.update(p => p + 1);
  }

  /* ── Formatters ───────────────────────────────────────────── */
  fmtTime(iso: string | null | undefined): string {
    if (!iso) return '—';
    return new Intl.DateTimeFormat('en-US', {
      hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false,
    }).format(new Date(iso));
  }

  fmtDateTime(iso: string | null | undefined): string {
    if (!iso) return '—';
    return new Intl.DateTimeFormat('en-US', {
      month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false,
    }).format(new Date(iso));
  }

  fmtElapsed(secs: number): string {
    if (secs < 60)   return `${secs}s`;
    if (secs < 3600) return `${Math.floor(secs / 60)}m ${secs % 60}s`;
    return `${Math.floor(secs / 3600)}h ${Math.floor((secs % 3600) / 60)}m`;
  }

  fmtNum(v?: number): string { return v == null ? '—' : String(v); }

  stepLabel(raw: string): string {
    return raw.replace(/_/g, ' ')
              .replace(/([a-z])([A-Z])/g, '$1 $2')
              .replace(/\b\w/g, c => c.toUpperCase())
              .trim();
  }

  parseJson(s: string | undefined): string {
    if (!s) return '{}';
    try { return JSON.stringify(JSON.parse(s), null, 2); } catch { return s; }
  }

  triggerScan(): void {
    if (this.simulatingTrigger()) return;
    this.simulatingTrigger.set(true);
    this.simulator.triggerScan().subscribe({
      next: (res) => {
        this.toast.success('Scan triggered', `Instance #${res.instanceId} is now processing.`);
        this.simulatingTrigger.set(false);
        setTimeout(() => this.refreshLiveList(), 500);
      },
      error: () => {
        this.toast.error('Trigger failed', 'Could not simulate a scan event.');
        this.simulatingTrigger.set(false);
      },
    });
  }

  /**
   * Extracts all validation failure reasons from the variables object.
   * The backend stores them as keys ending in "FailReason", e.g.:
   *   weightFailReason, containerFailReason, dimensionFailReason, etc.
   *
   * Returns an array of { label, reason } objects for display.
   * Only includes keys that have a non-empty string value.
   *
   * Also includes the top-level "failReason" key if present
   * (used for engine-level failures from WorkflowExecutor.fail()).
   */
  getValidationFailures(vars: InstanceVariables): { label: string; reason: string }[] {
    const results: { label: string; reason: string }[] = [];

    for (const key of Object.keys(vars)) {
      const value = vars[key];
      if (typeof value !== 'string' || !value.trim()) continue;

      if (key === 'failReason') {
        results.push({ label: 'Execution', reason: value });
      } else if (key.endsWith('FailReason')) {
        const raw = key.replace(/FailReason$/, '');
        const label = raw
          .replace(/([a-z])([A-Z])/g, '$1 $2')
          .replace(/^./, c => c.toUpperCase())
          .trim();
        results.push({ label, reason: value });
      }
    }
    return results;
  }

  /**
   * Show the fixed-position tooltip for a step.
   * Calculates viewport coordinates from the hovered element so the tooltip
   * renders via position:fixed — completely outside every overflow container.
   */
  showStepTooltip(
    event: MouseEvent,
    step: string,
    vars: InstanceVariables,
    isLast: boolean,
    status: string
  ): void {
    const tip = this.getStepTooltip(step, vars, isLast, status);
    if (!tip) return;

    const el   = event.currentTarget as HTMLElement;
    const rect = el.getBoundingClientRect();

    // Tooltip width ~220px, center it over the step
    const tooltipW = 220;
    const left = Math.max(8, rect.left + rect.width / 2 - tooltipW / 2);
    // Position above the step with 10px gap
    const top  = rect.top - 10; // will be shifted up by CSS (transform: translateY(-100%))

    this.activeStepTooltip = {
      top,
      left,
      title:     tip.title,
      reason:    tip.reason,
      isFail:    this.isInvalidStep(step) || (isLast && status === 'FAILED'),
      isRunning: isLast && status === 'RUNNING',
    };
  }

  hideStepTooltip(): void {
    this.activeStepTooltip = null;
  }

  /**
   * Returns tooltip content for a single execution path step.
   * - For completed (green) steps: "Validation passed"
   * - For invalid (red) steps: label + failure reason from *FailReason keys
   * - For active (spinning) steps: "In progress…"
   * - For engine-error last steps: failReason if present
   *
   * Matching logic: strip "Invalid"/"Valid" suffix from step name,
   * then look for a matching *FailReason key (case-insensitive prefix match).
   */
  getStepTooltip(
    step: string,
    vars: InstanceVariables,
    isLast: boolean,
    status: string
  ): { title: string; reason?: string } | null {

    const lower = step.toLowerCase();

    // Running — last step is the active one
    if (isLast && status === 'RUNNING') {
      return { title: 'In progress…' };
    }

    // Invalid step — find matching FailReason
    if (lower.includes('invalid')) {
      // Extract the handler prefix: "weightInvalid" → "weight"
      const prefix = lower.replace('invalid', '').replace(/[^a-z]/g, '');
      // Search all vars for a FailReason key whose prefix matches
      for (const key of Object.keys(vars)) {
        if (!key.endsWith('FailReason')) continue;
        const keyPrefix = key.replace(/FailReason$/i, '').toLowerCase();
        if (prefix && (keyPrefix.includes(prefix) || prefix.includes(keyPrefix))) {
          const val = vars[key];
          if (typeof val === 'string' && val.trim()) {
            const label = key.replace(/FailReason$/, '')
              .replace(/([a-z])([A-Z])/g, '$1 $2')
              .replace(/^./, c => c.toUpperCase())
              .trim();
            return { title: `${label} validation failed`, reason: val };
          }
        }
      }
      // Fallback if no specific reason found
      const label = this.stepLabel(step).replace(/invalid/i, '').trim();
      return { title: `${label || 'Validation'} failed` };
    }

    // Engine FAILED last step
    if (isLast && status === 'FAILED') {
      const reason = typeof vars['failReason'] === 'string' ? vars['failReason'] : undefined;
      return { title: 'Execution stopped', reason };
    }

    // Normal completed step
    const label = this.stepLabel(step);
    return { title: `${label} passed` };
  }

}



