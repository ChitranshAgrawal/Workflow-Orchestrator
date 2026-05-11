export class RestrictedContextPadProvider {
  static $inject = ['contextPad', 'config.contextPadProvider', 'elementFactory', 'create', 'modeling'];

  private _elementFactory: any;
  private _create: any;

  constructor(
    contextPad: any,
    _config: any,
    elementFactory: any,
    create: any,
    _modeling: any,
  ) {
    this._elementFactory = elementFactory;
    this._create = create;
    contextPad.registerProvider(5000, this);
  }

  getContextPadEntries(element: any): (entries: any) => any {
    const elementFactory = this._elementFactory;
    const create         = this._create;

    /**
     * Helper — creates a drag/click action that starts placing a new shape.
     */
    function appendAction(type: string, className: string, title: string) {
      function createShape(event: any, el: any) {
        const shape = elementFactory.createShape({ type });
        create.start(event, shape, { source: el });
      }
      return {
        group:  'append',
        className,
        title,
        action: { dragstart: createShape, click: createShape },
      };
    }

    return function enforceWhitelist(entries: any) {

      // ── Step 1: Remove everything bpmn-js added ────────────────
      // Whitelist approach — safer than blacklist across versions.
      const KEEP = new Set(['connect', 'delete']);
      Object.keys(entries)
        .filter(k => !KEEP.has(k))
        .forEach(k => delete entries[k]);

      // ── Step 2: Add back ONLY the two append actions we want ───
      // These are only useful on StartEvent and Task elements.
      // On EndEvent and SequenceFlow they are not added (no outgoing needed).
      const type = element.type;

      if (type === 'bpmn:StartEvent' || type === 'bpmn:Task') {
        entries['append.task'] = appendAction(
          'bpmn:Task',
          'bpmn-icon-task',
          'Add Validation Step'
        );
        entries['append.end-event'] = appendAction(
          'bpmn:EndEvent',
          'bpmn-icon-end-event-none',
          'Add End Point (Lane)'
        );
      }

      return entries;
    };
  }
}





