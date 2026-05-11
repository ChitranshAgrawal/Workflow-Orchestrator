import {
  Component, Input, Output, EventEmitter,
  signal, computed, OnChanges, SimpleChanges, inject, OnInit
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { WorkflowApiService, HandlerDto } from '../../../core/api/workflow-api.service';

export interface ConditionSaveEvent {
  elementId: string;
  condition: string;
  label: string;
}

export interface TaskNameSaveEvent {
  elementId: string;
  handlerKey: string;
  displayName: string;
}

export interface NameSaveEvent {
  elementId: string;
  name: string;
}

export interface PathTarget {
  type: 'new-end' | 'new-task' | 'existing';
  value: string;
  displayName?: string;
}

export interface BuildAndConnectEvent {
  sourceId:      string;
  handlerKey:    string;
  successTarget: PathTarget;
  failureTarget: PathTarget;
}

export function variableForHandlerKey(key: string): string {
  if (key.includes('container'))  return 'containerValid';
  if (key.includes('weight'))     return 'weightValid';
  if (key.includes('dimension'))  return 'dimensionValid';
  const stripped = key.replace(/validationhandler$/i, '').replace(/handler$/i, '');
  return stripped ? stripped + 'Valid' : 'result';
}

interface OutgoingFlowSummary {
  id: string;
  targetName: string;
  targetType: string;
  hasCondition: boolean;
  conditionValue: 'true' | 'false' | '';
  label: string;
}

export interface CanvasElement {
  id: string;
  name: string;
  elementType: 'bpmn:EndEvent' | 'bpmn:Task';
}

export function normalizeLane(raw: string): string | null {
  const trimmed = raw.trim().toLowerCase().replace(/\s+/g, ' ');
  const match = trimmed.match(/^lane\s*(\d+)$/);
  if (!match) return null;
  return `Lane ${match[1]}`;
}

function normalizeScanner(raw: string): string | null {
  const trimmed = raw.trim().toLowerCase().replace(/\s+/g, ' ');
  const match = trimmed.match(/^scanner\s*(\d+)$/);
  if (!match) return null;
  return `Scanner ${match[1]}`;
}

@Component({
  selector: 'app-properties-panel',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './properties-panel.html',
  styleUrl: './properties-panel.scss',
})
export class PropertiesPanel implements OnChanges, OnInit {
  @Input() element: any = null;
  @Input() modeler: any = null;

  @Output() conditionSaved  = new EventEmitter<ConditionSaveEvent>();
  @Output() taskNameSaved   = new EventEmitter<TaskNameSaveEvent>();
  @Output() nameSaved       = new EventEmitter<NameSaveEvent>();
  @Output() deselected      = new EventEmitter<void>();
  @Output() buildAndConnect = new EventEmitter<BuildAndConnectEvent>();

  private workflowApi = inject(WorkflowApiService);

  handlers        = signal<HandlerDto[]>([]);
  handlersLoading = signal(false);
  handlersError   = signal('');
  selectKey       = signal(0);

  selectedElement = signal<any>(null);
  elementType     = signal<string>('');

  startLabel      = signal('');
  startLabelError = signal('');

  taskHandler        = signal('');
  taskHandlerError   = signal('');
  taskFlowConditions = signal<Record<string, 'true' | 'false' | ''>>({});
  taskFlowErrors     = signal<Record<string, string>>({});
  taskOutgoingFlows  = signal<OutgoingFlowSummary[]>([]);

  endEventLabel      = signal('');
  endEventLabelError = signal('');

  isGatewayFlow   = signal(false);
  plainFlowSource = signal('');
  plainFlowTarget = signal('');

  usedHandlerKeys = signal<Set<string>>(new Set());
  canvasElements  = signal<CanvasElement[]>([]);

  successMode = signal<'new-end' | 'new-task' | 'existing'>('new-end');
  failureMode = signal<'new-end' | 'new-task' | 'existing'>('new-end');

  successLaneName = signal('');
  failureLaneName = signal('');
  successHandlerKey = signal('');
  failureHandlerKey = signal('');
  successExistingId = signal('');
  failureExistingId = signal('');

  successError = signal('');
  failureError = signal('');

  alreadyBuilt = signal(false);

  /**
   * Tracks whether the current taskHandler selection has been saved to
   * the canvas element's businessObject. True when the dropdown value
   * matches the element's actual saved name AND a handler is selected.
   * Used to disable the "Save Validation Type" button after saving.
   */
  taskHandlerSaved = signal(false);

  sameTargetWarning = computed(() =>
    this.successMode() === 'existing' &&
    this.failureMode() === 'existing' &&
    !!this.successExistingId() &&
    this.successExistingId() === this.failureExistingId()
  );

  allUsedHandlerKeys = computed(() => new Set(this.usedHandlerKeys()));

  elementTypeKey = computed(() => {
    const t = this.elementType();
    if (t === 'bpmn:StartEvent')   return 'start';
    if (t === 'bpmn:EndEvent')     return 'end';
    if (t === 'bpmn:Task')         return 'task';
    if (t === 'bpmn:SequenceFlow') return 'flow';
    return 'unknown';
  });

  elementTypeLabel = computed(() => {
    const t = this.elementType();
    if (t === 'bpmn:StartEvent')   return 'Starting Point';
    if (t === 'bpmn:EndEvent')     return 'End Point';
    if (t === 'bpmn:Task')         return 'Validation Step';
    if (t === 'bpmn:SequenceFlow') return 'Arrow / Connection';
    return t;
  });

  selectedHandler = computed(() =>
    this.handlers().find(h => h.key === this.taskHandler()) ?? null
  );

  canBuild = computed(() => {
    if (this.sameTargetWarning()) return false;

    const sOk = this.successMode() === 'existing'
      ? !!this.successExistingId()
      : this.successMode() === 'new-end'
        ? !!normalizeLane(this.successLaneName())
        : !!this.successHandlerKey();

    const fOk = this.failureMode() === 'existing'
      ? !!this.failureExistingId()
      : this.failureMode() === 'new-end'
        ? !!normalizeLane(this.failureLaneName())
        : !!this.failureHandlerKey();

    return sOk && fOk;
  });

  isHandlerUsedByOther(key: string): boolean {
    return this.usedHandlerKeys().has(key);
  }

  isHandlerUsedByPath(key: string, forSuccess: boolean): boolean {
    // Never allow the current task's own validation to be re-used in child tasks
    if (key === this.taskHandler()) return true;

    if (forSuccess) {
      return this.failureMode() === 'new-task' && this.failureHandlerKey() === key;
    }
    return this.successMode() === 'new-task' && this.successHandlerKey() === key;
  }

  swapPaths(): void {
    const sModeOld = this.successMode();
    const fModeOld = this.failureMode();
    const sLane    = this.successLaneName();
    const fLane    = this.failureLaneName();
    const sHandler = this.successHandlerKey();
    const fHandler = this.failureHandlerKey();
    const sId      = this.successExistingId();
    const fId      = this.failureExistingId();

    this.successMode.set(fModeOld);
    this.failureMode.set(sModeOld);
    this.successLaneName.set(fLane);
    this.failureLaneName.set(sLane);
    this.successHandlerKey.set(fHandler);
    this.failureHandlerKey.set(sHandler);
    this.successExistingId.set(fId);
    this.failureExistingId.set(sId);
    this.successError.set('');
    this.failureError.set('');
  }

  ngOnInit(): void { this.loadHandlers(); }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['element']) this.loadElement(this.element);
  }

  loadHandlers(): void {
    this.handlersLoading.set(true);
    this.handlersError.set('');
    this.workflowApi.listHandlers().subscribe({
      next: (handlers) => {
        this.handlers.set(handlers);
        this.handlersLoading.set(false);
        if (this.taskHandler()) this.selectKey.update(k => k + 1);
      },
      error: () => {
        this.handlersError.set('Could not load validation types. Please refresh.');
        this.handlersLoading.set(false);
      },
    });
  }

  private refreshUsedHandlerKeys(currentId: string): void {
    if (!this.modeler) { this.usedHandlerKeys.set(new Set()); return; }
    const registry = this.modeler.get('elementRegistry');
    const used = new Set<string>();
    registry.filter((el: any) => el.type === 'bpmn:Task').forEach((task: any) => {
      if (task.id === currentId) return;
      const key = task.businessObject?.name?.trim();
      if (key) used.add(key);
    });
    this.usedHandlerKeys.set(used);
  }

  private refreshCanvasElements(currentId: string): void {
    if (!this.modeler) { this.canvasElements.set([]); return; }
    const registry = this.modeler.get('elementRegistry');
    const items: CanvasElement[] = [];
    registry.filter((el: any) =>
      el.type === 'bpmn:EndEvent' || el.type === 'bpmn:Task'
    ).forEach((el: any) => {
      if (el.id === currentId) return;
      const savedName = el.businessObject?.name?.trim();
      const fallback  = el.type === 'bpmn:EndEvent' ? 'End Point' : 'Validation Step';
      items.push({ id: el.id, name: savedName || fallback, elementType: el.type });
    });
    this.canvasElements.set(items);
  }

  loadElement(el: any): void {
    this.startLabelError.set('');
    this.taskHandlerError.set('');
    this.endEventLabelError.set('');
    this.taskFlowErrors.set({});
    this.successError.set('');
    this.failureError.set('');
    this.taskHandlerSaved.set(false);

    if (!el) { this.selectedElement.set(null); this.elementType.set(''); return; }

    this.selectedElement.set(el);
    this.elementType.set(el.type);
    const bo = el.businessObject;

    switch (el.type) {
      case 'bpmn:StartEvent':
        this.startLabel.set(bo?.name?.trim() || '');
        break;

      case 'bpmn:Task': {
        const savedKey = bo?.name?.trim() || '';
        this.taskHandler.set(savedKey);
        this.selectKey.update(k => k + 1);
        this.refreshUsedHandlerKeys(el.id);
        this.refreshCanvasElements(el.id);

        // If a handler is already saved on this element, mark it as saved
        // so the button starts disabled (no need to re-save on panel open)
        this.taskHandlerSaved.set(!!savedKey);

        const directOutgoing: any[] = el.outgoing || [];
        const internalFlow = directOutgoing.find(
          (f: any) => f.target?.type === 'bpmn:ExclusiveGateway'
        );
        const conditionFlows: any[] = internalFlow
          ? (internalFlow.target?.outgoing || [])
          : directOutgoing.filter((f: any) => f.target?.type !== 'bpmn:ExclusiveGateway');

        this.alreadyBuilt.set(conditionFlows.length > 0);

        if (conditionFlows.length > 0) {
          this.successMode.set('existing');
          this.failureMode.set('existing');
          for (const flow of conditionFlows) {
            const condition = flow.businessObject?.conditionExpression?.body?.trim() || '';
            const match = condition.match(/==\s*(true|false)$/);
            if (match?.[1] === 'true')  this.successExistingId.set(flow.target?.id || '');
            if (match?.[1] === 'false') this.failureExistingId.set(flow.target?.id || '');
          }
        } else {
          this.successMode.set('new-end');
          this.failureMode.set('new-end');
          this.successLaneName.set('');
          this.failureLaneName.set('');
          this.successHandlerKey.set('');
          this.failureHandlerKey.set('');
          this.successExistingId.set('');
          this.failureExistingId.set('');
        }

        const summaries: OutgoingFlowSummary[] = conditionFlows.map((flow: any) => {
          const fbo       = flow.businessObject;
          const condition = fbo?.conditionExpression?.body?.trim() || '';
          const match     = condition.match(/==\s*(true|false)$/);
          const condVal   = (match?.[1] as 'true' | 'false') || '';
          const targetName = flow.target?.businessObject?.name?.trim()
            || this.friendlyTypeName(flow.target?.type) || '?';
          return { id: flow.id, targetName, targetType: flow.target?.type || '',
                   hasCondition: !!condition, conditionValue: condVal, label: fbo?.name?.trim() || '' };
        });

        this.taskOutgoingFlows.set(summaries);
        const condMap: Record<string, 'true' | 'false' | ''> = {};
        for (const s of summaries) condMap[s.id] = s.conditionValue;
        this.taskFlowConditions.set(condMap);
        break;
      }

      case 'bpmn:SequenceFlow': {
        this.isGatewayFlow.set(
          el.source?.type === 'bpmn:ExclusiveGateway' || el.source?.type === 'bpmn:Task'
        );
        this.plainFlowSource.set(el.source?.businessObject?.name?.trim() || this.friendlyTypeName(el.source?.type) || '?');
        this.plainFlowTarget.set(el.target?.businessObject?.name?.trim() || this.friendlyTypeName(el.target?.type) || '?');
        break;
      }

      case 'bpmn:EndEvent':
        this.endEventLabel.set(bo?.name?.trim() || '');
        break;

      default:
        this.selectedElement.set(null); this.elementType.set(''); break;
    }
  }

  private friendlyTypeName(type: string | undefined): string {
    if (!type) return '?';
    if (type === 'bpmn:StartEvent')   return 'Starting Point';
    if (type === 'bpmn:EndEvent')     return 'End Point';
    if (type === 'bpmn:Task')         return 'Validation Step';
    return type.replace('bpmn:', '');
  }

  onStartLabelChange(e: Event): void {
    this.startLabel.set((e.target as HTMLInputElement).value);
    this.startLabelError.set('');
  }

  saveStartEvent(): void {
    const normalized = normalizeScanner(this.startLabel());
    if (!normalized) { this.startLabelError.set('Please write it like: Scanner 1  or  Scanner 2'); return; }
    this.startLabel.set(normalized);
    this.startLabelError.set('');
    this.nameSaved.emit({ elementId: this.selectedElement()!.id, name: normalized });
  }

  onHandlerNgModelChange(value: string): void {
    this.taskHandler.set(value);
    if (value) this.taskHandlerError.set('');
    // When user changes the dropdown, mark as unsaved so the button re-enables
    this.taskHandlerSaved.set(false);
  }

  saveTask(): void {
    if (!this.taskHandler()) { this.taskHandlerError.set('Please pick a validation type first.'); return; }
    const handler     = this.selectedHandler();
    const displayName = handler?.displayName ?? this.taskHandler();
    this.taskHandlerError.set('');
    this.taskNameSaved.emit({ elementId: this.selectedElement()!.id, handlerKey: this.taskHandler(), displayName });
    this.refreshUsedHandlerKeys(this.selectedElement()!.id);
    // Mark as saved — disables the button until user changes the dropdown again
    this.taskHandlerSaved.set(true);
  }

  saveBuildAndConnect(): void {
    this.successError.set('');
    this.failureError.set('');

    if (!this.taskHandler()) {
      this.taskHandlerError.set('Please save the validation type first.');
      return;
    }

    let successTarget: PathTarget;
    if (this.successMode() === 'existing') {
      if (!this.successExistingId()) { this.successError.set('Please pick an element.'); return; }
      successTarget = { type: 'existing', value: this.successExistingId() };
    } else if (this.successMode() === 'new-end') {
      const normalized = normalizeLane(this.successLaneName());
      if (!normalized) { this.successError.set('Write it like: Lane 1  or  Lane 2'); return; }
      this.successLaneName.set(normalized);
      successTarget = { type: 'new-end', value: normalized };
    } else {
      if (!this.successHandlerKey()) { this.successError.set('Please pick a validation type.'); return; }
      const h = this.handlers().find(x => x.key === this.successHandlerKey());
      successTarget = { type: 'new-task', value: this.successHandlerKey(), displayName: h?.displayName };
    }

    let failureTarget: PathTarget;
    if (this.failureMode() === 'existing') {
      if (!this.failureExistingId()) { this.failureError.set('Please pick an element.'); return; }
      failureTarget = { type: 'existing', value: this.failureExistingId() };
    } else if (this.failureMode() === 'new-end') {
      const normalized = normalizeLane(this.failureLaneName());
      if (!normalized) { this.failureError.set('Write it like: Lane 1  or  Lane 2'); return; }
      this.failureLaneName.set(normalized);
      failureTarget = { type: 'new-end', value: normalized };
    } else {
      if (!this.failureHandlerKey()) { this.failureError.set('Please pick a validation type.'); return; }
      const h = this.handlers().find(x => x.key === this.failureHandlerKey());
      failureTarget = { type: 'new-task', value: this.failureHandlerKey(), displayName: h?.displayName };
    }

    if (successTarget.type === 'existing' && failureTarget.type === 'existing'
        && successTarget.value === failureTarget.value) {
      this.failureError.set('Success and Failure cannot go to the same element.');
      return;
    }

    this.buildAndConnect.emit({
      sourceId:      this.selectedElement()!.id,
      handlerKey:    this.taskHandler(),
      successTarget,
      failureTarget,
    });
  }

  onFlowConditionChange(flowId: string, value: 'true' | 'false' | ''): void {
    const current = { ...this.taskFlowConditions() };
    current[flowId] = value;
    const flows = this.taskOutgoingFlows();
    if (flows.length === 2) {
      const sibling = flows.find(f => f.id !== flowId);
      if (sibling && value) current[sibling.id] = value === 'true' ? 'false' : 'true';
    }
    this.taskFlowConditions.set({ ...current });
    const errs = { ...this.taskFlowErrors() };
    errs[flowId] = '';
    this.taskFlowErrors.set(errs);
  }

  saveAllFlowConditions(): void {
    const flows = this.taskOutgoingFlows();
    let allValid = true;
    for (const flow of flows) {
      const val = this.taskFlowConditions()[flow.id];
      if (!val) {
        const errs = { ...this.taskFlowErrors() };
        errs[flow.id] = 'Please select Success or Failure for this arrow.';
        this.taskFlowErrors.set(errs);
        allValid = false;
      }
    }
    if (!allValid) return;
    const variable = variableForHandlerKey(this.taskHandler());
    for (const flow of flows) {
      const val = this.taskFlowConditions()[flow.id]!;
      this.conditionSaved.emit({ elementId: flow.id, condition: `${variable} == ${val}`, label: val === 'true' ? 'Success' : 'Failure' });
    }
    const el = this.selectedElement();
    if (el) setTimeout(() => this.loadElement(el), 50);
  }

  getFlowCondition(flowId: string): 'true' | 'false' | '' { return this.taskFlowConditions()[flowId] ?? ''; }
  getFlowError(flowId: string): string { return this.taskFlowErrors()[flowId] ?? ''; }

  onEndEventLabelChange(e: Event): void {
    this.endEventLabel.set((e.target as HTMLInputElement).value);
    this.endEventLabelError.set('');
  }

  saveEndEvent(): void {
    const normalized = normalizeLane(this.endEventLabel());
    if (!normalized) { this.endEventLabelError.set('Please write it like: Lane 1  or  Lane 2'); return; }
    this.endEventLabel.set(normalized);
    this.endEventLabelError.set('');
    this.nameSaved.emit({ elementId: this.selectedElement()!.id, name: normalized });
  }

  clearSelection(): void { this.selectedElement.set(null); this.deselected.emit(); }
}



