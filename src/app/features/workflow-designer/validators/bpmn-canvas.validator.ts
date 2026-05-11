export interface ValidationError {
  elementId: string | null;
  elementName: string | null;
  rule: string;
  message: string;
  severity: 'error' | 'warning';
}

export interface ValidationResult {
  valid: boolean;
  errors: ValidationError[];
  warnings: ValidationError[];
}

const SUPPORTED_TYPES = new Set([
  'bpmn:StartEvent',
  'bpmn:EndEvent',
  'bpmn:Task',
  'bpmn:ExclusiveGateway',
  'bpmn:SequenceFlow',
  'bpmn:Process',
  'bpmn:Definitions',
  'label',
]);

function friendlyName(shape: any): string {
  const saved = shape.businessObject?.name?.trim();
  if (saved) return `"${saved}"`;
  switch (shape.type) {
    case 'bpmn:StartEvent':  return 'The Starting Point (Scanner)';
    case 'bpmn:EndEvent':    return 'An End Point (Lane)';
    case 'bpmn:Task':        return 'A Validation Step';
    case 'bpmn:ExclusiveGateway': return 'A Gateway';
    default: return 'An element';
  }
}

export class BpmnCanvasValidator {
  validate(modeler: any): ValidationResult {
    const errors: ValidationError[] = [];
    const warnings: ValidationError[] = [];

    const elementRegistry = modeler.get('elementRegistry');
    const elements = elementRegistry.getAll();

    const startEvents = elements.filter((el: any) => el.type === 'bpmn:StartEvent');
    const endEvents   = elements.filter((el: any) => el.type === 'bpmn:EndEvent');
    const tasks       = elements.filter((el: any) => el.type === 'bpmn:Task');
    const shapes      = elements.filter((el: any) =>
      el.type !== 'bpmn:SequenceFlow' &&
      el.type !== 'label' &&
      el.type !== 'bpmn:Process' &&
      el.type !== '__implicitroot'
    );

    // ── Empty canvas ──────────────────────────────────────────────────────────
    if (shapes.length === 0) {
      errors.push({
        elementId: null, elementName: null,
        rule: 'EMPTY_DIAGRAM',
        message: 'The canvas is empty. Start by dragging a Starting Point (Scanner), then a Validation Step, then an End Point (Lane) onto the canvas.',
        severity: 'error',
      });
      return { valid: false, errors, warnings };
    }

    // ── Rule 1: Exactly one Start Event ──────────────────────────────────────
    if (startEvents.length === 0) {
      errors.push({
        elementId: null, elementName: null,
        rule: 'MISSING_START_EVENT',
        message: 'No Starting Point found. Add the thin circle (Scanner) to show where items enter the workflow.',
        severity: 'error',
      });
    } else if (startEvents.length > 1) {
      errors.push({
        elementId: null, elementName: null,
        rule: 'MULTIPLE_START_EVENTS',
        message: `You have ${startEvents.length} Starting Points but a workflow can only have one. Remove the extras.`,
        severity: 'error',
      });
    }

    // ── Rule 2: At least one End Event ───────────────────────────────────────
    if (endEvents.length === 0) {
      errors.push({
        elementId: null, elementName: null,
        rule: 'MISSING_END_EVENT',
        message: 'No End Point found. Add at least one End Point (thick circle / Lane) to show where items finish.',
        severity: 'error',
      });
    }

    // ── Rule 3: No unsupported element types ──────────────────────────────────
    for (const el of shapes) {
      if (!SUPPORTED_TYPES.has(el.type)) {
        errors.push({
          elementId: el.id,
          elementName: el.businessObject?.name?.trim() || null,
          rule: 'UNSUPPORTED_ELEMENT',
          message: `An unsupported element type "${el.type.replace('bpmn:', '')}" was found. Please remove it — only Starting Points, Validation Steps, and End Points are allowed.`,
          severity: 'error',
        });
      }
    }

    // ── Rule 4: No disconnected elements ─────────────────────────────────────
    for (const shape of shapes) {
      if (shape.type === 'bpmn:StartEvent')       continue;
      if (shape.type === 'bpmn:EndEvent')         continue;
      if (shape.type === 'bpmn:ExclusiveGateway') continue;

      const hasIncoming = shape.incoming && shape.incoming.length > 0;
      const hasOutgoing = shape.outgoing && shape.outgoing.length > 0;
      const label = friendlyName(shape);

      if (!hasIncoming) {
        errors.push({
          elementId: shape.id,
          elementName: shape.businessObject?.name?.trim() || null,
          rule: 'DISCONNECTED_INCOMING',
          message: `${label} has no arrow coming into it. Connect an arrow from the previous step to this one.`,
          severity: 'error',
        });
      }
      if (!hasOutgoing) {
        errors.push({
          elementId: shape.id,
          elementName: shape.businessObject?.name?.trim() || null,
          rule: 'DISCONNECTED_OUTGOING',
          message: `${label} has no arrow going out of it. Connect an arrow from this step to the next one.`,
          severity: 'error',
        });
      }
    }

    // ── Rule 5: Start Event connectivity ─────────────────────────────────────
    for (const el of startEvents) {
      if (el.incoming && el.incoming.length > 0) {
        errors.push({
          elementId: el.id, elementName: 'Starting Point',
          rule: 'START_HAS_INCOMING',
          message: 'The Starting Point cannot have arrows coming into it — it is where the workflow begins.',
          severity: 'error',
        });
      }
      if (!el.outgoing || el.outgoing.length === 0) {
        errors.push({
          elementId: el.id, elementName: 'Starting Point',
          rule: 'START_NOT_CONNECTED',
          message: 'The Starting Point has no outgoing arrow. Draw an arrow from it to the first Validation Step.',
          severity: 'error',
        });
      }
    }

    // ── Rule 6: End Event connectivity ───────────────────────────────────────
    for (const el of endEvents) {
      const label = friendlyName(el);
      if (el.outgoing && el.outgoing.length > 0) {
        errors.push({
          elementId: el.id, elementName: el.businessObject?.name?.trim() || 'End Point',
          rule: 'END_HAS_OUTGOING',
          message: `${label} has an arrow going out of it. End Points are the finish line — they cannot connect to anything further.`,
          severity: 'error',
        });
      }
      if (!el.incoming || el.incoming.length === 0) {
        errors.push({
          elementId: el.id, elementName: el.businessObject?.name?.trim() || 'End Point',
          rule: 'END_NOT_CONNECTED',
          message: `${label} has no arrow coming into it. Connect a Success or Failure path to this End Point.`,
          severity: 'error',
        });
      }
    }

    // ── Rule 7: Tasks must have a handler assigned ────────────────────────────
    for (const task of tasks) {
      const name = task.businessObject?.name?.trim();
      if (!name) {
        errors.push({
          elementId: task.id, elementName: null,
          rule: 'TASK_NO_HANDLER',
          message: 'A Validation Step has no check type selected. Click it and choose what it should validate (e.g. Container, Weight).',
          severity: 'error',
        });
      }
    }

    // ── Rule 8: Tasks must have exactly 2 outgoing paths ─────────────────────
    for (const task of tasks) {
      const outgoing: any[] = task.outgoing || [];
      const label = friendlyName(task);

      if (outgoing.length < 2) {
        errors.push({
          elementId: task.id,
          elementName: task.businessObject?.name?.trim() || null,
          rule: 'TASK_NEEDS_TWO_PATHS',
          message: `${label} needs exactly 2 outgoing arrows — one for Success and one for Failure. It currently has ${outgoing.length}. Use "Build & Connect" in the panel to set both paths.`,
          severity: 'error',
        });
      } else if (outgoing.length > 2) {
        errors.push({
          elementId: task.id,
          elementName: task.businessObject?.name?.trim() || null,
          rule: 'TASK_TOO_MANY_PATHS',
          message: `${label} has ${outgoing.length} outgoing arrows but only 2 are allowed (Success and Failure). Delete the extra arrow(s).`,
          severity: 'error',
        });
      }

      // Each outgoing flow must have a condition expression
      for (const flow of outgoing) {
        const condition = flow.businessObject?.conditionExpression?.body?.trim();
        if (!condition) {
          errors.push({
            elementId: flow.id,
            elementName: flow.businessObject?.name?.trim() || null,
            rule: 'MISSING_PATH_CONDITION',
            message: `An arrow from ${label} has no Success/Failure label. Click ${label} and save both path labels in the properties panel.`,
            severity: 'error',
          });
        }
      }
    }

    // ── Rule 9: End Event labels must be set and unique ───────────────────────
    const endLabelsSeen = new Map<string, string>();
    for (const el of endEvents) {
      const name = el.businessObject?.name?.trim();
      if (!name) {
        errors.push({
          elementId: el.id,
          elementName: null,
          rule: 'MISSING_ENDPOINT_LABEL',
          message: 'An End Point has no lane name. Click it and give it a unique name like "Lane 1".',
          severity: 'error',
        });
        continue;
      }
      const key = name.toLowerCase();
      if (endLabelsSeen.has(key)) {
        errors.push({
          elementId: el.id,
          elementName: name,
          rule: 'DUPLICATE_ENDPOINT_LABEL',
          message: `Two End Points share the name "${name}". Each End Point must have a unique lane name.`,
          severity: 'error',
        });
      } else {
        endLabelsSeen.set(key, el.id);
      }
    }

    // ── Rule 10: Skip user-placed gateways without names ─────────────────────
    const explicitGateways = elements.filter((el: any) =>
      el.type === 'bpmn:ExclusiveGateway' &&
      !(el.businessObject?.id || '').startsWith('__agw_')
    );
    for (const gw of explicitGateways) {
      if (!gw.businessObject?.name?.trim()) {
        errors.push({
          elementId: gw.id, elementName: null,
          rule: 'GATEWAY_NO_NAME',
          message: 'A Gateway has no name. Click it and add a name in the properties panel.',
          severity: 'error',
        });
      }
    }

    return {
      valid: errors.length === 0,
      errors,
      warnings,
    };
  }
}





