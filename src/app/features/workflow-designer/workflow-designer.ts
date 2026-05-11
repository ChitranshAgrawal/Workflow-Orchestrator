import {
  Component, OnDestroy, ViewChild, ElementRef,
  signal, AfterViewInit, inject, OnInit, computed, HostListener
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, ActivatedRoute } from '@angular/router';

import { DeployModal, DeployFormData } from '../../shared/components/deploy-modal/deploy-modal';
import { WorkflowApiService } from '../../core/api/workflow-api.service';
import { WorkflowDefinitionService } from '../../core/services/workflow-definition.service';
import { ToastService } from '../../core/services/toast.service';

import { RestrictedPaletteProvider } from './providers/restricted-palette.provider';
import { RestrictedContextPadProvider } from './providers/restricted-context-pad.provider';
import { GatewayFlowLimitProvider } from './providers/gateway-flow-limit.provider';
import { BpmnXmlTransformer } from './utils/bpmn-xml-transformer';

import { Subject, Observable } from 'rxjs';

import {
  PropertiesPanel,
  ConditionSaveEvent,
  TaskNameSaveEvent,
  NameSaveEvent,
  BuildAndConnectEvent,
  normalizeLane,
  variableForHandlerKey,
} from './properties-panel/properties-panel';

import { ValidationModal } from './validation-modal/validation-modal';
import { BpmnCanvasValidator, ValidationError } from './validators/bpmn-canvas.validator';
import { BpmnDiffUtil } from './utils/bpmn-diff.util';

@Component({
  selector: 'app-workflow-designer',
  standalone: true,
  imports: [CommonModule, DeployModal, PropertiesPanel, ValidationModal],
  templateUrl: './workflow-designer.html',
  styleUrl: './workflow-designer.scss',
})
export class WorkflowDesignerComponent implements OnInit, AfterViewInit, OnDestroy {

  @ViewChild('bpmnCanvas') canvasRef!: ElementRef<HTMLDivElement>;
  @ViewChild(DeployModal) deployModalRef!: DeployModal;

  loading = signal(true);
  elementCount = signal(0);
  showDeployModal = signal(false);
  currentXml = signal('');

  isEditMode = signal(false);
  editKey = signal('');
  editVersion = signal(0);
  editDescription = signal('');
  nextVersion = signal(1);
  showQuickHelp = signal(false);

  private originalXml = '';

  selectedElement = signal<any>(null);
  private leaveConfirmSubject: Subject<boolean> | null = null;

  showValidationModal = signal(false);
  validationErrors = signal<ValidationError[]>([]);
  validationWarnings = signal<ValidationError[]>([]);

  hasUnsavedChanges = signal(false);
  showResetConfirm = signal(false);
  showLeaveConfirm = signal(false);

  private pendingNavUrl: string | null = null;
  deployedSuccessfully = false;

  existingWorkflowKeys = computed(() =>
    new Set(this.workflowStore.latestVersions().map(d => d.workflow_key.toLowerCase()))
  );

  modeler: any = null;
  private padObserver: MutationObserver | null = null;
  private validator = new BpmnCanvasValidator();

  private router = inject(Router);
  private route = inject(ActivatedRoute);
  private workflowApi = inject(WorkflowApiService);
  private workflowStore = inject(WorkflowDefinitionService);
  private toast = inject(ToastService);

  @HostListener('window:beforeunload', ['$event'])
  onBeforeUnload(e: BeforeUnloadEvent): void {
    if (this.hasUnsavedChanges() && !this.deployedSuccessfully) {
      e.preventDefault();
      e.returnValue = '';
    }
  }

  // ── Lifecycle ─────────────────────────────────────────────

  ngOnInit(): void {
    this.workflowStore.definitions();

    const key     = this.route.snapshot.queryParamMap.get('key');
    const version = this.route.snapshot.queryParamMap.get('version');

    if (key) {
      this.isEditMode.set(true);
      this.editKey.set(key);
      if (version) this.editVersion.set(Number(version));
    }
  }

  async ngAfterViewInit(): Promise<void> {
    await this.initModeler();
  }

  private async initModeler(): Promise<void> {
    try {
      const BpmnModeler = (await import('bpmn-js/lib/Modeler')).default;

      this.modeler = new BpmnModeler({
        container: this.canvasRef.nativeElement,
        additionalModules: [
          {
            __init__: ['restrictedPaletteProvider'],
            restrictedPaletteProvider: ['type', RestrictedPaletteProvider],
          },
          {
            __init__: ['restrictedContextPadProvider'],
            restrictedContextPadProvider: ['type', RestrictedContextPadProvider],
          },
          {
            __init__: ['gatewayFlowLimitProvider'],
            gatewayFlowLimitProvider: ['type', GatewayFlowLimitProvider],
          },
          {
            __init__: ['elementSizePatcher'],
            elementSizePatcher: ['type', class {
              static $inject = ['elementFactory'];
              constructor(elementFactory: any) {
                const orig = elementFactory.createShape.bind(elementFactory);
                elementFactory.createShape = (attrs: any) => {
                  if (attrs?.type === 'bpmn:Task') {
                    attrs = { ...attrs, width: attrs.width ?? 190, height: attrs.height ?? 120 };
                  }
                  if (attrs?.type === 'bpmn:EndEvent' || attrs?.type === 'bpmn:StartEvent') {
                    attrs = { ...attrs, width: attrs.width ?? 46, height: attrs.height ?? 46 };
                  }
                  return orig(attrs);
                };
              }
            }],
          },
        ],
      });

      const eventBus        = this.modeler.get('eventBus');
      const elementRegistry = this.modeler.get('elementRegistry');
      const modeling        = this.modeler.get('modeling');

      // ── Auto-name + resize start events on import ──────────────
      eventBus.on('import.done', () => {
        elementRegistry
          .filter((el: any) => el.type === 'bpmn:StartEvent')
          .forEach((el: any) => {
            if (!el.businessObject?.name?.trim()) {
              modeling.updateProperties(el, { name: 'Scanner' });
            }
            if (el.width < 46 || el.height < 46) {
              modeling.resizeShape(el, {
                x: el.x - (46 - el.width) / 2,
                y: el.y - (46 - el.height) / 2,
                width:  46,
                height: 46,
              });
            }
          });
      });

      // ── Fix label + name new start events on creation ──────────
      eventBus.on('commandStack.shape.create.postExecute', (event: any) => {
        const shape = event.context.shape;
        if (shape.type === 'bpmn:StartEvent') {
          modeling.updateProperties(shape, { name: 'Scanner' });
        }
        if (shape.type === 'bpmn:Task') {
          requestAnimationFrame(() => this.fixTaskLabelBounds(shape));
        }
      });

      // ── Fix label bounds when shape is added to canvas ─────────
      eventBus.on('shape.added', (event: any) => {
        const shape = event.element;
        if (shape.type === 'bpmn:Task') {
          this.fixTaskLabelBounds(shape);
        }
      });

      // ── Fix label bounds after full import render ───────────────
      eventBus.on('import.render.complete', () => {
        elementRegistry
          .filter((el: any) => el.type === 'bpmn:Task')
          .forEach((el: any) => this.fixTaskLabelBounds(el));
      });

      // ── Fix label bounds on elements.changed ───────────────────
      eventBus.on('elements.changed', (event: any) => {
        const changed: any[] = event.elements || [];
        const tasksNeedingFix = changed.filter((el: any) => el.type === 'bpmn:Task');
        if (tasksNeedingFix.length > 0) {
          requestAnimationFrame(() => {
            tasksNeedingFix.forEach((t: any) => this.fixTaskLabelBounds(t));
          });
        }
      });

      // ── Context pad DOM enforcement ────────────────────────────
      const KEEP_ACTIONS = new Set(['connect', 'delete', 'append.end-event', 'append.append-task']);

      const enforceContextPad = () => {
        const pad = this.canvasRef.nativeElement.querySelector('.djs-context-pad');
        if (!pad) return;
        pad.querySelectorAll<HTMLElement>('.entry').forEach(entry => {
          const action = entry.getAttribute('data-action') ?? '';
          if (!KEEP_ACTIONS.has(action)) entry.remove();
        });
      };

      this.padObserver = new MutationObserver(enforceContextPad);
      this.padObserver.observe(this.canvasRef.nativeElement, {
        childList: true,
        subtree:   true,
      });

      this.modeler.on('contextPad.open', () => {
        enforceContextPad();
        requestAnimationFrame(enforceContextPad);
      });

      // ── Track unsaved changes ──────────────────────────────────
      eventBus.on('commandStack.changed', () => {
        this.hasUnsavedChanges.set(true);
      });

      // ── Load diagram ───────────────────────────────────────────
      if (this.isEditMode()) {
        try {
          const dto = await this.workflowApi
            .getByKeyAndVersion(this.editKey(), this.editVersion())
            .toPromise();

          if (dto?.bpmn_xml) {
            const canvasXml = BpmnXmlTransformer.toCanvasXml(dto.bpmn_xml);
            await this.modeler.importXML(canvasXml);
            this.originalXml = dto.bpmn_xml;
            this.editDescription.set(dto.description ?? '');
            this.nextVersion.set((dto.version ?? this.editVersion()) + 1);
          } else {
            await this.modeler.createDiagram();
            this.originalXml = '';
          }
        } catch {
          this.toast.error('Load failed', 'Could not fetch workflow. Starting blank.');
          await this.modeler.createDiagram();
        }
      } else {
        await this.modeler.createDiagram();
      }

      // Reset dirty flag after initial load
      this.hasUnsavedChanges.set(false);

      // Resize any StartEvent that predates the elementSizePatcher
      this.resizeExistingStartEvents();

      // ── Final label-bounds pass after everything is settled ────
      requestAnimationFrame(() => {
        elementRegistry
          .filter((el: any) => el.type === 'bpmn:Task')
          .forEach((el: any) => this.fixTaskLabelBounds(el));
      });

      if (this.isEditMode()) {
        this.modeler.get('canvas').zoom('fit-viewport');
      } else {
        this.zoomComfortable();
      }
      this.loading.set(false);

      const elementRegistry2 = this.modeler.get('elementRegistry');
      this.elementCount.set(Math.max(0, elementRegistry2.size - 1));

      this.modeler.get('eventBus').on('elements.changed', () => {
        this.elementCount.set(Math.max(0, elementRegistry2.size - 1));
      });

      // ── Selection handler ──────────────────────────────────────
      this.modeler.get('eventBus').on('selection.changed', (event: any) => {
        const selected = event.newSelection;
        if (selected && selected.length === 1) {
          const el = selected[0];

          if (el.type === 'bpmn:StartEvent') {
            this.selectedElement.set(null);
            return;
          }

          if (el.type === 'bpmn:ExclusiveGateway') {
            const incoming: any[] = el.incoming || [];
            const internalFlow = incoming.find(
              (f: any) => f.source?.type === 'bpmn:Task'
            );
            if (internalFlow?.source) {
              this.selectedElement.set(internalFlow.source);
            } else {
              this.selectedElement.set(null);
            }
            return;
          }

          if (el.type === 'bpmn:SequenceFlow') {
            const fromTask  = el.source?.type === 'bpmn:Task';
            const toGateway = el.target?.type === 'bpmn:ExclusiveGateway';
            if (fromTask && toGateway) {
              this.selectedElement.set(null);
              return;
            }
            if (el.source?.type === 'bpmn:ExclusiveGateway') {
              const gwIncoming: any[] = el.source?.incoming || [];
              const internalFlow = gwIncoming.find(
                (f: any) => f.source?.type === 'bpmn:Task'
              );
              if (internalFlow?.source) {
                this.selectedElement.set(internalFlow.source);
                return;
              }
            }
          }

          const editableTypes = ['bpmn:EndEvent', 'bpmn:Task', 'bpmn:SequenceFlow'];
          this.selectedElement.set(editableTypes.includes(el.type) ? el : null);

        } else {
          this.selectedElement.set(null);
        }
      });

    } catch (err) {
      console.error('BPMN Modeler init error:', err);
      this.loading.set(false);
    }
  }

  // ── Center SVG task labels via direct DOM manipulation ────────
  //
  // bpmn-js renders Task labels as SVG <text><tspan x="N" y="M">.
  // The x value is computed from bpmn-js's internal font measurement
  // at its default 12px normal weight. Our CSS overrides to 13px bold
  // change the actual rendered text width, so bpmn-js's calculated x
  // is wrong and the text appears off-center.
  //
  // Fix: get the shape's DOM node via canvas.getGraphics(), find the
  // <text> element inside .djs-visual, set text-anchor="middle" on it,
  // and set x = shape.width / 2 on every <tspan>. Also recalculate y
  // so multi-line text is vertically centered within the shape.
  //
  private fixTaskLabelBounds(shape: any): void {
    if (!shape || shape.type !== 'bpmn:Task') return;

    const canvas = this.modeler?.get('canvas');
    if (!canvas) return;

    try {
      const gfx: SVGElement = canvas.getGraphics(shape);
      if (!gfx) return;

      const textEl = gfx.querySelector<SVGTextElement>('.djs-visual text');
      if (!textEl) return;

      const shapeW  = shape.width  ?? 190;
      const shapeH  = shape.height ?? 120;
      const cx      = shapeW / 2;

      // Set text-anchor so SVG centers text around the x coordinate
      textEl.setAttribute('text-anchor', 'middle');

      const tspans = Array.from(textEl.querySelectorAll<SVGTSpanElement>('tspan'));
      if (tspans.length === 0) return;

      // Font metrics we're actually rendering at (must match CSS overrides)
      const fontSize   = 13;
      const lineHeight = 1.35;
      const lineH      = fontSize * lineHeight;

      // Total text block height for all lines
      const totalH = tspans.length * lineH;

      // Start y so the text block is vertically centered in the shape.
      // SVG y on <tspan> is the baseline, so offset by fontSize.
      const startY = (shapeH - totalH) / 2 + fontSize;

      tspans.forEach((tspan, i) => {
        tspan.setAttribute('x', String(cx));
        tspan.setAttribute('y', String(Math.round(startY + i * lineH)));
      });

    } catch {
      // DOM not ready yet — the rAF / event-driven callers will retry
    }
  }

  // ── Properties panel handlers ──────────────────────────────────

  onConditionSaved(event: ConditionSaveEvent): void {
    if (!this.modeler) return;
    const elementRegistry = this.modeler.get('elementRegistry');
    const modeling        = this.modeler.get('modeling');
    const moddle          = this.modeler.get('moddle');
    const element         = elementRegistry.get(event.elementId);
    if (!element) return;
    modeling.updateProperties(element, {
      conditionExpression: moddle.create('bpmn:FormalExpression', { body: event.condition }),
      name: event.label || undefined,
    });
    this.toast.success('Saved', `Outcome set to "${event.label}".`);
  }

  onTaskNameSaved(event: TaskNameSaveEvent): void {
    if (!this.modeler) return;
    const element = this.modeler.get('elementRegistry').get(event.elementId);
    if (!element) return;
    this.modeler.get('modeling').updateProperties(element, {
      name: event.handlerKey,
    });
    this.toast.success('Validation Step saved', `Validation: ${event.displayName}`);
  }

  onNameSaved(event: NameSaveEvent): void {
    if (!this.modeler) return;
    const element = this.modeler.get('elementRegistry').get(event.elementId);
    if (!element) return;
    this.modeler.get('modeling').updateProperties(element, { name: event.name });
    this.toast.success('Saved', 'Label updated.');
  }

  onBuildAndConnect(event: BuildAndConnectEvent): void {
    if (!this.modeler) return;

    const elementRegistry = this.modeler.get('elementRegistry');
    const modeling        = this.modeler.get('modeling');
    const moddle          = this.modeler.get('moddle');
    const canvas          = this.modeler.get('canvas');

    const source = elementRegistry.get(event.sourceId);
    if (!source) return;

    // ── 1. Remove existing outgoing connections ──
    const existingOutgoing = [...(source.outgoing || [])];
    for (const flow of existingOutgoing) {
      if (flow.target?.type === 'bpmn:ExclusiveGateway') {
        const gwOut = [...(flow.target.outgoing || [])];
        for (const gf of gwOut) { try { modeling.removeConnection(gf); } catch (_) {} }
        try { modeling.removeConnection(flow); } catch (_) {}
        try { modeling.removeShape(flow.target); } catch (_) {}
      } else {
        try { modeling.removeConnection(flow); } catch (_) {}
      }
    }

    // ── 2. Layout positions ──
    const taskX  = source.x ?? 300;
    const taskY  = source.y ?? 200;
    const taskW  = source.width  ?? 140;
    const taskH  = source.height ?? 90;
    const taskCY = taskY + taskH / 2;

    const hGap  = 220;
    const vGap  = 130;
    const endW  = 46;  const endH  = 46;
    const tskW  = 190; const tskH  = 120;

    const successX = taskX + taskW + hGap;
    const failureX = taskX + taskW + hGap;
    const successY = taskCY - vGap / 2;
    const failureY = taskCY + vGap / 2;

    const root = canvas.getRootElement();

    // ── 3. Resolve / create SUCCESS target ──
    let successEl: any;
    if (event.successTarget.type === 'existing') {
      successEl = elementRegistry.get(event.successTarget.value);
    } else if (event.successTarget.type === 'new-end') {
      const laneName = normalizeLane(event.successTarget.value) ?? event.successTarget.value;
      successEl = modeling.createShape(
        { type: 'bpmn:EndEvent' },
        { x: successX, y: successY - endH / 2, width: endW, height: endH },
        root
      );
      modeling.updateProperties(successEl, { name: laneName });
    } else {
      successEl = modeling.createShape(
        { type: 'bpmn:Task' },
        { x: successX, y: successY - tskH / 2, width: tskW, height: tskH },
        root
      );
      modeling.updateProperties(successEl, { name: event.successTarget.value });
      requestAnimationFrame(() => this.fixTaskLabelBounds(successEl));
    }

    // ── 4. Resolve / create FAILURE target ──
    let failureEl: any;
    if (event.failureTarget.type === 'existing') {
      failureEl = elementRegistry.get(event.failureTarget.value);
    } else if (event.failureTarget.type === 'new-end') {
      const laneName = normalizeLane(event.failureTarget.value) ?? event.failureTarget.value;
      failureEl = modeling.createShape(
        { type: 'bpmn:EndEvent' },
        { x: failureX, y: failureY - endH / 2 + vGap / 2, width: endW, height: endH },
        root
      );
      modeling.updateProperties(failureEl, { name: laneName });
    } else {
      failureEl = modeling.createShape(
        { type: 'bpmn:Task' },
        { x: failureX, y: failureY - tskH / 2 + vGap / 2, width: tskW, height: tskH },
        root
      );
      modeling.updateProperties(failureEl, { name: event.failureTarget.value });
      requestAnimationFrame(() => this.fixTaskLabelBounds(failureEl));
    }

    if (!successEl || !failureEl) {
      this.toast.error('Failed', 'Could not resolve connection targets.');
      return;
    }

    // ── 5. Draw connections with condition expressions ──
    const variable = variableForHandlerKey(event.handlerKey);

    const successFlow = modeling.connect(source, successEl);
    modeling.updateProperties(successFlow, {
      conditionExpression: moddle.create('bpmn:FormalExpression', { body: `${variable} == true` }),
      name: 'Success',
    });

    const failureFlow = modeling.connect(source, failureEl);
    modeling.updateProperties(failureFlow, {
      conditionExpression: moddle.create('bpmn:FormalExpression', { body: `${variable} == false` }),
      name: 'Failure',
    });

    const sLabel = event.successTarget.displayName ?? event.successTarget.value;
    const fLabel = event.failureTarget.displayName ?? event.failureTarget.value;
    this.toast.success('Built!', `Success → ${sLabel}, Failure → ${fLabel}`);

    setTimeout(() => {
      this.modeler.get('selection').select([source]);
      this.zoomFit();
    }, 120);
  }

  onPanelDeselected(): void {
    if (!this.modeler) return;
    this.modeler.get('selection').select([]);
    this.selectedElement.set(null);
  }

  // ── Reset diagram ──────────────────────────────────────────────

  openResetConfirm(): void {
    if (this.hasUnsavedChanges()) {
      this.showResetConfirm.set(true);
    } else {
      this.executeReset();
    }
  }

  cancelReset(): void { this.showResetConfirm.set(false); }

  async confirmReset(): Promise<void> {
    this.showResetConfirm.set(false);
    await this.executeReset();
  }

  private async executeReset(): Promise<void> {
    if (!this.modeler) return;
    this.selectedElement.set(null);

    if (this.isEditMode()) {
      try {
        const dto = await this.workflowApi
          .getByKeyAndVersion(this.editKey(), this.editVersion())
          .toPromise();
        if (dto?.bpmn_xml) {
          const canvasXml = BpmnXmlTransformer.toCanvasXml(dto.bpmn_xml);
          await this.modeler.importXML(canvasXml);
          this.originalXml = dto.bpmn_xml;
        }
      } catch {
        this.toast.error('Reset failed', 'Could not reload workflow.');
      }
    } else {
      await this.modeler.createDiagram();
    }

    if (this.isEditMode()) {
      this.modeler.get('canvas').zoom('fit-viewport');
    } else {
      this.zoomComfortable();
    }
    this.resizeExistingStartEvents();

    // Re-run label fix after reset
    requestAnimationFrame(() => {
      this.modeler.get('elementRegistry')
        .filter((el: any) => el.type === 'bpmn:Task')
        .forEach((el: any) => this.fixTaskLabelBounds(el));
    });

    this.hasUnsavedChanges.set(false);
  }

  // ── Navigate-away guard ────────────────────────────────────────

  navigateSafely(url: string, event?: Event): void {
    event?.preventDefault();
    if (this.hasUnsavedChanges() && !this.deployedSuccessfully) {
      this.pendingNavUrl = url;
      this.showLeaveConfirm.set(true);
    } else {
      this.router.navigateByUrl(url);
    }
  }

  requestLeaveConfirmation(): Observable<boolean> {
    this.pendingNavUrl = null;
    this.showLeaveConfirm.set(true);
    this.leaveConfirmSubject = new Subject<boolean>();
    return this.leaveConfirmSubject.asObservable();
  }

  cancelLeave(): void {
    this.showLeaveConfirm.set(false);
    this.pendingNavUrl = null;
    if (this.leaveConfirmSubject) {
      this.leaveConfirmSubject.next(false);
      this.leaveConfirmSubject.complete();
      this.leaveConfirmSubject = null;
    }
  }

  confirmLeave(): void {
    this.showLeaveConfirm.set(false);
    this.hasUnsavedChanges.set(false);

    if (this.leaveConfirmSubject) {
      this.leaveConfirmSubject.next(true);
      this.leaveConfirmSubject.complete();
      this.leaveConfirmSubject = null;
    } else {
      const url = this.pendingNavUrl ?? '/definitions';
      this.pendingNavUrl = null;
      this.router.navigateByUrl(url);
    }
  }

  // ── Deploy flow ────────────────────────────────────────────────

  async openDeployModal(): Promise<void> {
    if (!this.modeler) return;

    const result = this.validator.validate(this.modeler);
    if (!result.valid) {
      this.validationErrors.set(result.errors);
      this.validationWarnings.set(result.warnings);
      this.showValidationModal.set(true);
      return;
    }

    try {
      const { xml: rawXml } = await this.modeler.saveXML({ format: true });
      const backendXml = BpmnXmlTransformer.toBackendXml(rawXml);

      if (this.isEditMode() && this.originalXml) {
        if (BpmnDiffUtil.isIdentical(this.originalXml, backendXml)) {
          this.toast.warning('No changes detected', 'Make some changes before deploying.');
          return;
        }
      }

      this.currentXml.set(backendXml);
      this.showDeployModal.set(true);
    } catch (err) {
      console.error('Deploy modal error:', err);
      this.toast.error('Failed', 'Could not read workflow data.');
    }
  }

  onDeploy(data: DeployFormData): void {
    this.workflowApi.deploy({
      workflow_key: data.workflow_key,
      bpmn_xml:     this.currentXml(),
      description:  data.description ?? '',
    }).subscribe({
      next: (res) => {
        this.workflowStore.addDeployed(res.data);
        this.toast.success(
          this.isEditMode() ? 'Workflow updated!' : 'Workflow deployed!',
          `Key: ${res.data.workflow_key} · v${res.data.version}`,
        );
        this.showDeployModal.set(false);
        this.deployedSuccessfully = true;
        this.hasUnsavedChanges.set(false);
        this.router.navigate(['/definitions']);
      },
      error: (err) => {
        this.toast.error('Deploy failed', err.message || 'Backend error.');
        this.deployModalRef?.resetDeploying();
      },
    });
  }

  onDeployCancel(): void { this.showDeployModal.set(false); }
  onValidationModalClose(): void { this.showValidationModal.set(false); }

  // ── Canvas controls ────────────────────────────────────────────

  resetDiagram(): void { this.openResetConfirm(); }

  zoomFit(): void {
    if (!this.modeler) return;
    const registry = this.modeler.get('elementRegistry');
    const meaningfulCount = registry.filter(
      (el: any) => el.type !== 'bpmn:Process' && el.type !== '__implicitroot'
    ).length;
    if (meaningfulCount > 2) {
      this.modeler.get('canvas').zoom('fit-viewport');
    } else {
      this.zoomComfortable();
    }
  }

  private zoomComfortable(): void {
    if (!this.modeler) return;
    this.modeler.get('canvas').zoom('fit-viewport');
  }

  async exportXml(): Promise<void> {
    if (!this.modeler) return;
    try {
      const { xml: rawXml } = await this.modeler.saveXML({ format: true });
      const xml = BpmnXmlTransformer.toBackendXml(rawXml);

      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([xml], { type: 'application/xml' }));
      a.download = `workflow-${this.editKey() || 'new'}-${Date.now()}.bpmn`;
      a.click();
    } catch {
      this.toast.error('Export failed', 'Could not export workflow.');
    }
  }

  private resizeExistingStartEvents(): void {
    if (!this.modeler) return;
    const registry = this.modeler.get('elementRegistry');
    const modeling  = this.modeler.get('modeling');
    const TARGET_W = 46;
    const TARGET_H = 46;

    registry
      .filter((el: any) => el.type === 'bpmn:StartEvent')
      .forEach((el: any) => {
        if (el.width !== TARGET_W || el.height !== TARGET_H) {
          const cx = el.x + el.width  / 2;
          const cy = el.y + el.height / 2;
          modeling.resizeShape(el, {
            x: cx - TARGET_W / 2,
            y: cy - TARGET_H / 2,
            width:  TARGET_W,
            height: TARGET_H,
          });
        }
      });
  }

  ngOnDestroy(): void {
    this.padObserver?.disconnect();
    this.modeler?.destroy();
  }
}





