/* ── Static mock data for all tenants ──────────────────────────────────
 * Used by MockInterceptor when environment.useMockData === true.
 * ─────────────────────────────────────────────────────────────────────── */

/* ── BPMN XML Templates ─────────────────────────────────────────────── */

export const BPMN_TWO_OUTCOME = `<?xml version="1.0" encoding="UTF-8"?>
<bpmn:definitions xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xmlns:bpmn="http://www.omg.org/spec/BPMN/20100524/MODEL" xmlns:bpmndi="http://www.omg.org/spec/BPMN/20100524/DI" xmlns:dc="http://www.omg.org/spec/DD/20100524/DC" xmlns:di="http://www.omg.org/spec/DD/20100524/DI" id="Definitions_to" targetNamespace="http://bpmn.io/schema/bpmn">
  <bpmn:process id="Process_to" isExecutable="true">
    <bpmn:startEvent id="Start_to" name="Package Received"><bpmn:outgoing>f_to1</bpmn:outgoing></bpmn:startEvent>
    <bpmn:serviceTask id="Task_to1" name="Scan Package"><bpmn:incoming>f_to1</bpmn:incoming><bpmn:outgoing>f_to2</bpmn:outgoing></bpmn:serviceTask>
    <bpmn:serviceTask id="Task_to2" name="Validate Measurements"><bpmn:incoming>f_to2</bpmn:incoming><bpmn:outgoing>f_to3</bpmn:outgoing></bpmn:serviceTask>
    <bpmn:exclusiveGateway id="GW_to" name="Valid?"><bpmn:incoming>f_to3</bpmn:incoming><bpmn:outgoing>f_accept</bpmn:outgoing><bpmn:outgoing>f_reject</bpmn:outgoing></bpmn:exclusiveGateway>
    <bpmn:endEvent id="End_accept" name="Accept Lane"><bpmn:incoming>f_accept</bpmn:incoming></bpmn:endEvent>
    <bpmn:endEvent id="End_reject" name="Reject Lane"><bpmn:incoming>f_reject</bpmn:incoming></bpmn:endEvent>
    <bpmn:sequenceFlow id="f_to1" sourceRef="Start_to" targetRef="Task_to1"/>
    <bpmn:sequenceFlow id="f_to2" sourceRef="Task_to1" targetRef="Task_to2"/>
    <bpmn:sequenceFlow id="f_to3" sourceRef="Task_to2" targetRef="GW_to"/>
    <bpmn:sequenceFlow id="f_accept" name="Yes" sourceRef="GW_to" targetRef="End_accept"/>
    <bpmn:sequenceFlow id="f_reject" name="No" sourceRef="GW_to" targetRef="End_reject"/>
  </bpmn:process>
  <bpmndi:BPMNDiagram id="Diagram_to">
    <bpmndi:BPMNPlane id="Plane_to" bpmnElement="Process_to">
      <bpmndi:BPMNShape id="Start_to_di" bpmnElement="Start_to"><dc:Bounds x="152" y="202" width="36" height="36"/><bpmndi:BPMNLabel><dc:Bounds x="126" y="245" width="88" height="14"/></bpmndi:BPMNLabel></bpmndi:BPMNShape>
      <bpmndi:BPMNShape id="Task_to1_di" bpmnElement="Task_to1"><dc:Bounds x="240" y="180" width="100" height="80"/></bpmndi:BPMNShape>
      <bpmndi:BPMNShape id="Task_to2_di" bpmnElement="Task_to2"><dc:Bounds x="400" y="180" width="100" height="80"/></bpmndi:BPMNShape>
      <bpmndi:BPMNShape id="GW_to_di" bpmnElement="GW_to" isMarkerVisible="true"><dc:Bounds x="555" y="195" width="50" height="50"/><bpmndi:BPMNLabel><dc:Bounds x="565" y="252" width="32" height="14"/></bpmndi:BPMNLabel></bpmndi:BPMNShape>
      <bpmndi:BPMNShape id="End_accept_di" bpmnElement="End_accept"><dc:Bounds x="662" y="162" width="36" height="36"/><bpmndi:BPMNLabel><dc:Bounds x="641" y="205" width="79" height="14"/></bpmndi:BPMNLabel></bpmndi:BPMNShape>
      <bpmndi:BPMNShape id="End_reject_di" bpmnElement="End_reject"><dc:Bounds x="662" y="252" width="36" height="36"/><bpmndi:BPMNLabel><dc:Bounds x="642" y="295" width="78" height="14"/></bpmndi:BPMNLabel></bpmndi:BPMNShape>
      <bpmndi:BPMNEdge id="f_to1_di" bpmnElement="f_to1"><di:waypoint x="188" y="220"/><di:waypoint x="240" y="220"/></bpmndi:BPMNEdge>
      <bpmndi:BPMNEdge id="f_to2_di" bpmnElement="f_to2"><di:waypoint x="340" y="220"/><di:waypoint x="400" y="220"/></bpmndi:BPMNEdge>
      <bpmndi:BPMNEdge id="f_to3_di" bpmnElement="f_to3"><di:waypoint x="500" y="220"/><di:waypoint x="555" y="220"/></bpmndi:BPMNEdge>
      <bpmndi:BPMNEdge id="f_accept_di" bpmnElement="f_accept"><di:waypoint x="580" y="195"/><di:waypoint x="580" y="180"/><di:waypoint x="662" y="180"/><bpmndi:BPMNLabel><dc:Bounds x="607" y="162" width="22" height="14"/></bpmndi:BPMNLabel></bpmndi:BPMNEdge>
      <bpmndi:BPMNEdge id="f_reject_di" bpmnElement="f_reject"><di:waypoint x="580" y="245"/><di:waypoint x="580" y="270"/><di:waypoint x="662" y="270"/><bpmndi:BPMNLabel><dc:Bounds x="609" y="252" width="15" height="14"/></bpmndi:BPMNLabel></bpmndi:BPMNEdge>
    </bpmndi:BPMNPlane>
  </bpmndi:BPMNDiagram>
</bpmn:definitions>`;

export const BPMN_QUALITY = `<?xml version="1.0" encoding="UTF-8"?>
<bpmn:definitions xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xmlns:bpmn="http://www.omg.org/spec/BPMN/20100524/MODEL" xmlns:bpmndi="http://www.omg.org/spec/BPMN/20100524/DI" xmlns:dc="http://www.omg.org/spec/DD/20100524/DC" xmlns:di="http://www.omg.org/spec/DD/20100524/DI" id="Definitions_qg" targetNamespace="http://bpmn.io/schema/bpmn">
  <bpmn:process id="Process_qg" isExecutable="true">
    <bpmn:startEvent id="Start_qg" name="Package Arrives"><bpmn:outgoing>fq1</bpmn:outgoing></bpmn:startEvent>
    <bpmn:serviceTask id="Task_qg1" name="Inspect Package"><bpmn:incoming>fq1</bpmn:incoming><bpmn:outgoing>fq2</bpmn:outgoing></bpmn:serviceTask>
    <bpmn:serviceTask id="Task_qg2" name="Check Weight"><bpmn:incoming>fq2</bpmn:incoming><bpmn:outgoing>fq3</bpmn:outgoing></bpmn:serviceTask>
    <bpmn:serviceTask id="Task_qg3" name="Verify Dimensions"><bpmn:incoming>fq3</bpmn:incoming><bpmn:outgoing>fq4</bpmn:outgoing></bpmn:serviceTask>
    <bpmn:exclusiveGateway id="GW_qg" name="QC Pass?"><bpmn:incoming>fq4</bpmn:incoming><bpmn:outgoing>fq_pass</bpmn:outgoing><bpmn:outgoing>fq_fail</bpmn:outgoing></bpmn:exclusiveGateway>
    <bpmn:endEvent id="End_pass" name="Pass Lane"><bpmn:incoming>fq_pass</bpmn:incoming></bpmn:endEvent>
    <bpmn:endEvent id="End_fail" name="Fail Lane"><bpmn:incoming>fq_fail</bpmn:incoming></bpmn:endEvent>
    <bpmn:sequenceFlow id="fq1" sourceRef="Start_qg" targetRef="Task_qg1"/>
    <bpmn:sequenceFlow id="fq2" sourceRef="Task_qg1" targetRef="Task_qg2"/>
    <bpmn:sequenceFlow id="fq3" sourceRef="Task_qg2" targetRef="Task_qg3"/>
    <bpmn:sequenceFlow id="fq4" sourceRef="Task_qg3" targetRef="GW_qg"/>
    <bpmn:sequenceFlow id="fq_pass" name="Pass" sourceRef="GW_qg" targetRef="End_pass"/>
    <bpmn:sequenceFlow id="fq_fail" name="Fail" sourceRef="GW_qg" targetRef="End_fail"/>
  </bpmn:process>
  <bpmndi:BPMNDiagram id="Diagram_qg">
    <bpmndi:BPMNPlane id="Plane_qg" bpmnElement="Process_qg">
      <bpmndi:BPMNShape id="Start_qg_di" bpmnElement="Start_qg"><dc:Bounds x="152" y="202" width="36" height="36"/><bpmndi:BPMNLabel><dc:Bounds x="126" y="245" width="88" height="14"/></bpmndi:BPMNLabel></bpmndi:BPMNShape>
      <bpmndi:BPMNShape id="Task_qg1_di" bpmnElement="Task_qg1"><dc:Bounds x="240" y="180" width="100" height="80"/></bpmndi:BPMNShape>
      <bpmndi:BPMNShape id="Task_qg2_di" bpmnElement="Task_qg2"><dc:Bounds x="390" y="180" width="100" height="80"/></bpmndi:BPMNShape>
      <bpmndi:BPMNShape id="Task_qg3_di" bpmnElement="Task_qg3"><dc:Bounds x="540" y="180" width="100" height="80"/></bpmndi:BPMNShape>
      <bpmndi:BPMNShape id="GW_qg_di" bpmnElement="GW_qg" isMarkerVisible="true"><dc:Bounds x="695" y="195" width="50" height="50"/><bpmndi:BPMNLabel><dc:Bounds x="699" y="252" width="43" height="14"/></bpmndi:BPMNLabel></bpmndi:BPMNShape>
      <bpmndi:BPMNShape id="End_pass_di" bpmnElement="End_pass"><dc:Bounds x="802" y="162" width="36" height="36"/><bpmndi:BPMNLabel><dc:Bounds x="785" y="205" width="70" height="14"/></bpmndi:BPMNLabel></bpmndi:BPMNShape>
      <bpmndi:BPMNShape id="End_fail_di" bpmnElement="End_fail"><dc:Bounds x="802" y="252" width="36" height="36"/><bpmndi:BPMNLabel><dc:Bounds x="786" y="295" width="69" height="14"/></bpmndi:BPMNLabel></bpmndi:BPMNShape>
      <bpmndi:BPMNEdge id="fq1_di" bpmnElement="fq1"><di:waypoint x="188" y="220"/><di:waypoint x="240" y="220"/></bpmndi:BPMNEdge>
      <bpmndi:BPMNEdge id="fq2_di" bpmnElement="fq2"><di:waypoint x="340" y="220"/><di:waypoint x="390" y="220"/></bpmndi:BPMNEdge>
      <bpmndi:BPMNEdge id="fq3_di" bpmnElement="fq3"><di:waypoint x="490" y="220"/><di:waypoint x="540" y="220"/></bpmndi:BPMNEdge>
      <bpmndi:BPMNEdge id="fq4_di" bpmnElement="fq4"><di:waypoint x="640" y="220"/><di:waypoint x="695" y="220"/></bpmndi:BPMNEdge>
      <bpmndi:BPMNEdge id="fq_pass_di" bpmnElement="fq_pass"><di:waypoint x="720" y="195"/><di:waypoint x="720" y="180"/><di:waypoint x="802" y="180"/><bpmndi:BPMNLabel><dc:Bounds x="742" y="162" width="25" height="14"/></bpmndi:BPMNLabel></bpmndi:BPMNEdge>
      <bpmndi:BPMNEdge id="fq_fail_di" bpmnElement="fq_fail"><di:waypoint x="720" y="245"/><di:waypoint x="720" y="270"/><di:waypoint x="802" y="270"/><bpmndi:BPMNLabel><dc:Bounds x="744" y="252" width="20" height="14"/></bpmndi:BPMNLabel></bpmndi:BPMNEdge>
    </bpmndi:BPMNPlane>
  </bpmndi:BPMNDiagram>
</bpmn:definitions>`;

export const BPMN_ROUTING = `<?xml version="1.0" encoding="UTF-8"?>
<bpmn:definitions xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xmlns:bpmn="http://www.omg.org/spec/BPMN/20100524/MODEL" xmlns:bpmndi="http://www.omg.org/spec/BPMN/20100524/DI" xmlns:dc="http://www.omg.org/spec/DD/20100524/DC" xmlns:di="http://www.omg.org/spec/DD/20100524/DI" id="Definitions_rt" targetNamespace="http://bpmn.io/schema/bpmn">
  <bpmn:process id="Process_rt" isExecutable="true">
    <bpmn:startEvent id="Start_rt" name="Package Received"><bpmn:outgoing>fr1</bpmn:outgoing></bpmn:startEvent>
    <bpmn:serviceTask id="Task_rt1" name="Read Barcode"><bpmn:incoming>fr1</bpmn:incoming><bpmn:outgoing>fr2</bpmn:outgoing></bpmn:serviceTask>
    <bpmn:serviceTask id="Task_rt2" name="Decode Routing"><bpmn:incoming>fr2</bpmn:incoming><bpmn:outgoing>fr3</bpmn:outgoing></bpmn:serviceTask>
    <bpmn:exclusiveGateway id="GW_rt" name="Destination?"><bpmn:incoming>fr3</bpmn:incoming><bpmn:outgoing>fr_express</bpmn:outgoing><bpmn:outgoing>fr_standard</bpmn:outgoing><bpmn:outgoing>fr_return</bpmn:outgoing></bpmn:exclusiveGateway>
    <bpmn:endEvent id="End_express" name="Express Lane"><bpmn:incoming>fr_express</bpmn:incoming></bpmn:endEvent>
    <bpmn:endEvent id="End_standard" name="Standard Lane"><bpmn:incoming>fr_standard</bpmn:incoming></bpmn:endEvent>
    <bpmn:endEvent id="End_return" name="Return Lane"><bpmn:incoming>fr_return</bpmn:incoming></bpmn:endEvent>
    <bpmn:sequenceFlow id="fr1" sourceRef="Start_rt" targetRef="Task_rt1"/>
    <bpmn:sequenceFlow id="fr2" sourceRef="Task_rt1" targetRef="Task_rt2"/>
    <bpmn:sequenceFlow id="fr3" sourceRef="Task_rt2" targetRef="GW_rt"/>
    <bpmn:sequenceFlow id="fr_express" name="Express" sourceRef="GW_rt" targetRef="End_express"/>
    <bpmn:sequenceFlow id="fr_standard" name="Standard" sourceRef="GW_rt" targetRef="End_standard"/>
    <bpmn:sequenceFlow id="fr_return" name="Return" sourceRef="GW_rt" targetRef="End_return"/>
  </bpmn:process>
  <bpmndi:BPMNDiagram id="Diagram_rt">
    <bpmndi:BPMNPlane id="Plane_rt" bpmnElement="Process_rt">
      <bpmndi:BPMNShape id="Start_rt_di" bpmnElement="Start_rt"><dc:Bounds x="152" y="252" width="36" height="36"/><bpmndi:BPMNLabel><dc:Bounds x="126" y="295" width="88" height="14"/></bpmndi:BPMNLabel></bpmndi:BPMNShape>
      <bpmndi:BPMNShape id="Task_rt1_di" bpmnElement="Task_rt1"><dc:Bounds x="240" y="230" width="100" height="80"/></bpmndi:BPMNShape>
      <bpmndi:BPMNShape id="Task_rt2_di" bpmnElement="Task_rt2"><dc:Bounds x="400" y="230" width="100" height="80"/></bpmndi:BPMNShape>
      <bpmndi:BPMNShape id="GW_rt_di" bpmnElement="GW_rt" isMarkerVisible="true"><dc:Bounds x="555" y="245" width="50" height="50"/><bpmndi:BPMNLabel><dc:Bounds x="553" y="302" width="55" height="14"/></bpmndi:BPMNLabel></bpmndi:BPMNShape>
      <bpmndi:BPMNShape id="End_express_di" bpmnElement="End_express"><dc:Bounds x="662" y="142" width="36" height="36"/><bpmndi:BPMNLabel><dc:Bounds x="641" y="185" width="79" height="14"/></bpmndi:BPMNLabel></bpmndi:BPMNShape>
      <bpmndi:BPMNShape id="End_standard_di" bpmnElement="End_standard"><dc:Bounds x="662" y="252" width="36" height="36"/><bpmndi:BPMNLabel><dc:Bounds x="637" y="295" width="86" height="14"/></bpmndi:BPMNLabel></bpmndi:BPMNShape>
      <bpmndi:BPMNShape id="End_return_di" bpmnElement="End_return"><dc:Bounds x="662" y="362" width="36" height="36"/><bpmndi:BPMNLabel><dc:Bounds x="641" y="405" width="79" height="14"/></bpmndi:BPMNLabel></bpmndi:BPMNShape>
      <bpmndi:BPMNEdge id="fr1_di" bpmnElement="fr1"><di:waypoint x="188" y="270"/><di:waypoint x="240" y="270"/></bpmndi:BPMNEdge>
      <bpmndi:BPMNEdge id="fr2_di" bpmnElement="fr2"><di:waypoint x="340" y="270"/><di:waypoint x="400" y="270"/></bpmndi:BPMNEdge>
      <bpmndi:BPMNEdge id="fr3_di" bpmnElement="fr3"><di:waypoint x="500" y="270"/><di:waypoint x="555" y="270"/></bpmndi:BPMNEdge>
      <bpmndi:BPMNEdge id="fr_express_di" bpmnElement="fr_express"><di:waypoint x="580" y="245"/><di:waypoint x="580" y="160"/><di:waypoint x="662" y="160"/><bpmndi:BPMNLabel><dc:Bounds x="591" y="185" width="36" height="14"/></bpmndi:BPMNLabel></bpmndi:BPMNEdge>
      <bpmndi:BPMNEdge id="fr_standard_di" bpmnElement="fr_standard"><di:waypoint x="605" y="270"/><di:waypoint x="662" y="270"/><bpmndi:BPMNLabel><dc:Bounds x="613" y="252" width="46" height="14"/></bpmndi:BPMNLabel></bpmndi:BPMNEdge>
      <bpmndi:BPMNEdge id="fr_return_di" bpmnElement="fr_return"><di:waypoint x="580" y="295"/><di:waypoint x="580" y="380"/><di:waypoint x="662" y="380"/><bpmndi:BPMNLabel><dc:Bounds x="592" y="362" width="36" height="14"/></bpmndi:BPMNLabel></bpmndi:BPMNEdge>
    </bpmndi:BPMNPlane>
  </bpmndi:BPMNDiagram>
</bpmn:definitions>`;

/* ── Interfaces ─────────────────────────────────────────────────────── */

export interface MockUser {
  username: string;
  role: 'WAREHOUSE_OPERATOR' | 'WAREHOUSE_SUPERVISOR';
  instances: string[];
}

export interface MockWorkflowDef {
  workflow_key: string;
  version: number;
  is_active: boolean;
  description: string;
  bpmn_xml: string;
  created_at: string;
  updated_at: string;
}

export interface MockScanner {
  scanner_id: string;
  status: boolean;
}

export interface MockScannerConfig {
  scanner_plc_id: string;
  workflow_key: string;
  version: number;
  status: boolean;
  created_at: string;
}

export interface MockScanEvent {
  id: number;
  instance_id: number;
  scanner_id: string;
  barcode: string;
  weight?: number;
  length?: number;
  width?: number;
  height?: number;
  workflow_key: string;
  workflow_version: number;
  execution_status: 'COMPLETED' | 'FAILED';
  lane_name?: string;
  fail_reason?: string;
  execution_path?: string;
  scanned_at: string;
}

export interface TenantStaticData {
  workflows: MockWorkflowDef[];
  scanners: MockScanner[];
  configs: Record<string, MockScannerConfig | null>;
  scanEvents: MockScanEvent[];
}

/* ── Users ──────────────────────────────────────────────────────────── */

export const MOCK_USERS: Record<string, MockUser> = {
  ravi:  { username: 'ravi',  role: 'WAREHOUSE_OPERATOR',   instances: ['SULTANPUR', 'AMTA'] },
  priya: { username: 'priya', role: 'WAREHOUSE_OPERATOR',   instances: ['MERIL', 'SULTANPUR'] },
  ankit: { username: 'ankit', role: 'WAREHOUSE_SUPERVISOR', instances: ['SULTANPUR', 'AMTA', 'MERIL'] },
  deepa: { username: 'deepa', role: 'WAREHOUSE_SUPERVISOR', instances: ['AMTA', 'MERIL'] },
};

/* ── Handlers ───────────────────────────────────────────────────────── */

export const MOCK_HANDLERS = [
  { key: 'weightvalidationhandler',     displayName: 'Weight Validation' },
  { key: 'dimensionvalidationhandler',  displayName: 'Dimension Validation' },
  { key: 'barcodevalidationhandler',    displayName: 'Barcode Validation' },
  { key: 'containervalidationhandler',  displayName: 'Container Validation' },
  { key: 'qualitygatehandler',          displayName: 'Quality Gate' },
  { key: 'routinghandler',              displayName: 'Package Routing' },
  { key: 'fragiledetectionhandler',     displayName: 'Fragile Detection' },
];

/* ── Per-tenant static data ─────────────────────────────────────────── */

export const TENANT_DATA: Record<string, TenantStaticData> = {

  /* ════════════════ SULTANPUR ════════════════════════════════════ */
  sultanpur: {
    workflows: [
      { workflow_key: 'weight-validation', version: 1, is_active: true,  description: 'Validates package weight against allowed limits for Sultanpur inbound.', bpmn_xml: BPMN_TWO_OUTCOME, created_at: '2025-01-15T08:00:00Z', updated_at: '2025-03-01T10:00:00Z' },
      { workflow_key: 'weight-validation', version: 2, is_active: true,  description: 'Enhanced weight validation with tolerance thresholds (v2).', bpmn_xml: BPMN_TWO_OUTCOME, created_at: '2025-03-01T10:00:00Z', updated_at: '2025-04-10T09:30:00Z' },
      { workflow_key: 'dimension-check',   version: 1, is_active: true,  description: 'Checks package dimensions (L × W × H) against zone constraints.', bpmn_xml: BPMN_TWO_OUTCOME, created_at: '2025-02-10T11:00:00Z', updated_at: '2025-02-10T11:00:00Z' },
      { workflow_key: 'dimension-check',   version: 2, is_active: false, description: 'Pilot version of dimension check with tighter tolerances.', bpmn_xml: BPMN_TWO_OUTCOME, created_at: '2025-04-20T14:00:00Z', updated_at: '2025-04-20T14:00:00Z' },
      { workflow_key: 'barcode-routing',   version: 1, is_active: true,  description: 'Decodes barcode and routes package to Express, Standard or Return lane.', bpmn_xml: BPMN_ROUTING, created_at: '2025-02-20T09:00:00Z', updated_at: '2025-05-01T16:00:00Z' },
      { workflow_key: 'container-sorting', version: 1, is_active: false, description: 'Legacy container sorting workflow — superseded by v2.', bpmn_xml: BPMN_ROUTING, created_at: '2025-03-15T12:00:00Z', updated_at: '2025-03-15T12:00:00Z' },
      { workflow_key: 'container-sorting', version: 2, is_active: true,  description: 'Improved container sorting with multi-zone routing support.', bpmn_xml: BPMN_ROUTING, created_at: '2025-04-01T08:30:00Z', updated_at: '2026-01-15T11:00:00Z' },
    ],
    scanners: [
      { scanner_id: 'SC-1', status: true  },
      { scanner_id: 'SC-2', status: true  },
      { scanner_id: 'SC-3', status: true  },
      { scanner_id: 'SC-4', status: true  },
      { scanner_id: 'SC-5', status: false },
    ],
    configs: {
      'SC-1': { scanner_plc_id: 'SC-1', workflow_key: 'weight-validation', version: 2, status: true, created_at: '2025-04-15T10:00:00Z' },
      'SC-2': { scanner_plc_id: 'SC-2', workflow_key: 'dimension-check',   version: 1, status: true, created_at: '2025-02-20T09:30:00Z' },
      'SC-3': { scanner_plc_id: 'SC-3', workflow_key: 'barcode-routing',   version: 1, status: true, created_at: '2025-03-01T08:00:00Z' },
      'SC-4': null,
      'SC-5': null,
    },
    scanEvents: [
      { id: 1001, instance_id: 101, scanner_id: 'SC-1', barcode: 'PKG-SDPN-10421', weight: 8.5,  length: 40, width: 30, height: 25, workflow_key: 'weight-validation', workflow_version: 2, execution_status: 'COMPLETED', lane_name: 'Accept Lane', execution_path: 'Scan Package→Validate Measurements→Accept Lane', scanned_at: '2026-05-12T08:14:22Z' },
      { id: 1002, instance_id: 102, scanner_id: 'SC-2', barcode: 'PKG-SDPN-10422', weight: 3.2,  length: 20, width: 15, height: 10, workflow_key: 'dimension-check',   workflow_version: 1, execution_status: 'COMPLETED', lane_name: 'Accept Lane', execution_path: 'Scan Package→Validate Measurements→Accept Lane', scanned_at: '2026-05-12T08:22:41Z' },
      { id: 1003, instance_id: 103, scanner_id: 'SC-3', barcode: 'PKG-SDPN-10423', weight: 5.0,  length: 35, width: 25, height: 20, workflow_key: 'barcode-routing',   workflow_version: 1, execution_status: 'COMPLETED', lane_name: 'Express Lane', execution_path: 'Read Barcode→Decode Routing→Express Lane', scanned_at: '2026-05-12T08:33:05Z' },
      { id: 1004, instance_id: 104, scanner_id: 'SC-1', barcode: 'PKG-SDPN-10424', weight: 27.3, length: 80, width: 60, height: 50, workflow_key: 'weight-validation', workflow_version: 2, execution_status: 'COMPLETED', lane_name: 'Reject Lane', execution_path: 'Scan Package→Validate Measurements→Reject Lane', scanned_at: '2026-05-12T08:45:18Z' },
      { id: 1005, instance_id: 105, scanner_id: 'SC-2', barcode: 'PKG-SDPN-10425', weight: 1.1,  length: 12, width: 8,  height: 5,  workflow_key: 'dimension-check',   workflow_version: 1, execution_status: 'COMPLETED', lane_name: 'Accept Lane', execution_path: 'Scan Package→Validate Measurements→Accept Lane', scanned_at: '2026-05-12T09:02:55Z' },
      { id: 1006, instance_id: 106, scanner_id: 'SC-3', barcode: 'PKG-SDPN-10426', weight: 9.8,  length: 50, width: 40, height: 35, workflow_key: 'barcode-routing',   workflow_version: 1, execution_status: 'COMPLETED', lane_name: 'Standard Lane', execution_path: 'Read Barcode→Decode Routing→Standard Lane', scanned_at: '2026-05-12T09:18:33Z' },
      { id: 1007, instance_id: 107, scanner_id: 'SC-1', barcode: 'PKG-SDPN-10427', weight: 14.6, length: 55, width: 45, height: 40, workflow_key: 'weight-validation', workflow_version: 2, execution_status: 'COMPLETED', lane_name: 'Accept Lane', execution_path: 'Scan Package→Validate Measurements→Accept Lane', scanned_at: '2026-05-12T09:44:10Z' },
      { id: 1008, instance_id: 108, scanner_id: 'SC-2', barcode: 'PKG-SDPN-10428', weight: 0.8,  length: 8,  width: 6,  height: 4,  workflow_key: 'dimension-check',   workflow_version: 1, execution_status: 'FAILED', fail_reason: 'Workflow engine timeout after 30s', execution_path: 'Scan Package→Validate Measurements', scanned_at: '2026-05-12T10:05:44Z' },
      { id: 1009, instance_id: 109, scanner_id: 'SC-3', barcode: 'PKG-SDPN-10429', weight: 6.3,  length: 28, width: 22, height: 18, workflow_key: 'barcode-routing',   workflow_version: 1, execution_status: 'COMPLETED', lane_name: 'Standard Lane', execution_path: 'Read Barcode→Decode Routing→Standard Lane', scanned_at: '2026-05-12T10:22:01Z' },
      { id: 1010, instance_id: 110, scanner_id: 'SC-1', barcode: 'PKG-SDPN-10430', weight: 19.5, length: 70, width: 55, height: 45, workflow_key: 'weight-validation', workflow_version: 2, execution_status: 'COMPLETED', lane_name: 'Reject Lane', execution_path: 'Scan Package→Validate Measurements→Reject Lane', scanned_at: '2026-05-12T10:38:27Z' },
      { id: 1011, instance_id: 111, scanner_id: 'SC-2', barcode: 'PKG-SDPN-10431', weight: 4.7,  length: 25, width: 18, height: 14, workflow_key: 'dimension-check',   workflow_version: 1, execution_status: 'COMPLETED', lane_name: 'Accept Lane', execution_path: 'Scan Package→Validate Measurements→Accept Lane', scanned_at: '2026-05-11T14:11:08Z' },
      { id: 1012, instance_id: 112, scanner_id: 'SC-1', barcode: 'PKG-SDPN-10432', weight: 11.2, length: 48, width: 38, height: 30, workflow_key: 'weight-validation', workflow_version: 2, execution_status: 'COMPLETED', lane_name: 'Accept Lane', execution_path: 'Scan Package→Validate Measurements→Accept Lane', scanned_at: '2026-05-11T15:44:52Z' },
      { id: 1013, instance_id: 113, scanner_id: 'SC-3', barcode: 'PKG-SDPN-10433', weight: 7.9,  length: 42, width: 32, height: 28, workflow_key: 'barcode-routing',   workflow_version: 1, execution_status: 'COMPLETED', lane_name: 'Return Lane', execution_path: 'Read Barcode→Decode Routing→Return Lane', scanned_at: '2026-05-11T16:20:33Z' },
      { id: 1014, instance_id: 114, scanner_id: 'SC-2', barcode: 'PKG-SDPN-10434', weight: 2.4,  length: 16, width: 12, height: 9,  workflow_key: 'dimension-check',   workflow_version: 1, execution_status: 'COMPLETED', lane_name: 'Accept Lane', execution_path: 'Scan Package→Validate Measurements→Accept Lane', scanned_at: '2026-05-11T17:05:19Z' },
      { id: 1015, instance_id: 115, scanner_id: 'SC-1', barcode: 'PKG-SDPN-10435', weight: 24.1, length: 75, width: 58, height: 48, workflow_key: 'weight-validation', workflow_version: 2, execution_status: 'FAILED', fail_reason: 'Barcode unreadable — scanner calibration error', execution_path: 'Scan Package', scanned_at: '2026-05-11T17:48:44Z' },
      { id: 1016, instance_id: 116, scanner_id: 'SC-3', barcode: 'PKG-SDPN-10436', weight: 5.6,  length: 30, width: 23, height: 19, workflow_key: 'barcode-routing',   workflow_version: 1, execution_status: 'COMPLETED', lane_name: 'Express Lane', execution_path: 'Read Barcode→Decode Routing→Express Lane', scanned_at: '2026-05-10T09:12:07Z' },
      { id: 1017, instance_id: 117, scanner_id: 'SC-2', barcode: 'PKG-SDPN-10437', weight: 16.3, length: 62, width: 48, height: 38, workflow_key: 'dimension-check',   workflow_version: 1, execution_status: 'COMPLETED', lane_name: 'Reject Lane', execution_path: 'Scan Package→Validate Measurements→Reject Lane', scanned_at: '2026-05-10T10:35:29Z' },
      { id: 1018, instance_id: 118, scanner_id: 'SC-1', barcode: 'PKG-SDPN-10438', weight: 6.9,  length: 34, width: 26, height: 22, workflow_key: 'weight-validation', workflow_version: 2, execution_status: 'COMPLETED', lane_name: 'Accept Lane', execution_path: 'Scan Package→Validate Measurements→Accept Lane', scanned_at: '2026-05-10T11:58:14Z' },
      { id: 1019, instance_id: 119, scanner_id: 'SC-3', barcode: 'PKG-SDPN-10439', weight: 13.7, length: 58, width: 44, height: 36, workflow_key: 'barcode-routing',   workflow_version: 1, execution_status: 'COMPLETED', lane_name: 'Standard Lane', execution_path: 'Read Barcode→Decode Routing→Standard Lane', scanned_at: '2026-05-09T08:44:51Z' },
      { id: 1020, instance_id: 120, scanner_id: 'SC-2', barcode: 'PKG-SDPN-10440', weight: 3.8,  length: 22, width: 17, height: 13, workflow_key: 'dimension-check',   workflow_version: 1, execution_status: 'COMPLETED', lane_name: 'Accept Lane', execution_path: 'Scan Package→Validate Measurements→Accept Lane', scanned_at: '2026-05-09T09:30:22Z' },
      { id: 1021, instance_id: 121, scanner_id: 'SC-1', barcode: 'PKG-SDPN-10441', weight: 21.8, length: 72, width: 56, height: 46, workflow_key: 'weight-validation', workflow_version: 2, execution_status: 'COMPLETED', lane_name: 'Reject Lane', execution_path: 'Scan Package→Validate Measurements→Reject Lane', scanned_at: '2026-05-08T14:15:37Z' },
      { id: 1022, instance_id: 122, scanner_id: 'SC-3', barcode: 'PKG-SDPN-10442', weight: 4.2,  length: 26, width: 20, height: 16, workflow_key: 'barcode-routing',   workflow_version: 1, execution_status: 'COMPLETED', lane_name: 'Express Lane', execution_path: 'Read Barcode→Decode Routing→Express Lane', scanned_at: '2026-05-08T15:02:48Z' },
      { id: 1023, instance_id: 123, scanner_id: 'SC-2', barcode: 'PKG-SDPN-10443', weight: 9.1,  length: 44, width: 34, height: 28, workflow_key: 'dimension-check',   workflow_version: 1, execution_status: 'FAILED', fail_reason: 'Sensor offline — measurement could not be completed', execution_path: 'Scan Package', scanned_at: '2026-05-07T11:20:15Z' },
      { id: 1024, instance_id: 124, scanner_id: 'SC-1', barcode: 'PKG-SDPN-10444', weight: 7.4,  length: 38, width: 29, height: 24, workflow_key: 'weight-validation', workflow_version: 2, execution_status: 'COMPLETED', lane_name: 'Accept Lane', execution_path: 'Scan Package→Validate Measurements→Accept Lane', scanned_at: '2026-05-06T09:55:03Z' },
      { id: 1025, instance_id: 125, scanner_id: 'SC-3', barcode: 'PKG-SDPN-10445', weight: 18.0, length: 65, width: 50, height: 42, workflow_key: 'barcode-routing',   workflow_version: 1, execution_status: 'COMPLETED', lane_name: 'Standard Lane', execution_path: 'Read Barcode→Decode Routing→Standard Lane', scanned_at: '2026-05-05T16:41:29Z' },
    ],
  },

  /* ════════════════ AMTA ════════════════════════════════════════ */
  amta: {
    workflows: [
      { workflow_key: 'weight-validation', version: 1, is_active: true,  description: 'Inbound weight check for AMTA hub — 25 kg ceiling.', bpmn_xml: BPMN_TWO_OUTCOME, created_at: '2025-01-20T09:00:00Z', updated_at: '2025-01-20T09:00:00Z' },
      { workflow_key: 'dimension-check',   version: 1, is_active: true,  description: 'Checks package L × W × H against storage cell constraints.', bpmn_xml: BPMN_TWO_OUTCOME, created_at: '2025-01-25T10:00:00Z', updated_at: '2025-03-10T14:00:00Z' },
      { workflow_key: 'quality-gate',      version: 1, is_active: true,  description: 'Sequential inspect → weigh → dimension check with QC outcome.', bpmn_xml: BPMN_QUALITY, created_at: '2025-02-15T11:00:00Z', updated_at: '2025-02-15T11:00:00Z' },
      { workflow_key: 'quality-gate',      version: 2, is_active: true,  description: 'Improved quality gate with image inspection step (v2).', bpmn_xml: BPMN_QUALITY, created_at: '2025-04-05T08:30:00Z', updated_at: '2026-02-20T09:00:00Z' },
      { workflow_key: 'fragile-handling',  version: 1, is_active: false, description: 'Pilot fragile-item detection — currently disabled pending sensor calibration.', bpmn_xml: BPMN_TWO_OUTCOME, created_at: '2025-03-20T15:00:00Z', updated_at: '2025-03-20T15:00:00Z' },
    ],
    scanners: [
      { scanner_id: 'SC-1', status: true  },
      { scanner_id: 'SC-2', status: true  },
      { scanner_id: 'SC-3', status: false },
      { scanner_id: 'SC-4', status: true  },
    ],
    configs: {
      'SC-1': { scanner_plc_id: 'SC-1', workflow_key: 'weight-validation', version: 1, status: true, created_at: '2025-02-01T08:00:00Z' },
      'SC-2': { scanner_plc_id: 'SC-2', workflow_key: 'quality-gate',      version: 2, status: true, created_at: '2025-04-10T09:00:00Z' },
      'SC-3': null,
      'SC-4': { scanner_plc_id: 'SC-4', workflow_key: 'dimension-check',   version: 1, status: true, created_at: '2025-02-05T10:30:00Z' },
    },
    scanEvents: [
      { id: 2001, instance_id: 201, scanner_id: 'SC-1', barcode: 'PKG-AMTA-20311', weight: 5.1,  length: 30, width: 20, height: 15, workflow_key: 'weight-validation', workflow_version: 1, execution_status: 'COMPLETED', lane_name: 'Accept Lane', execution_path: 'Scan Package→Validate Measurements→Accept Lane', scanned_at: '2026-05-12T07:50:10Z' },
      { id: 2002, instance_id: 202, scanner_id: 'SC-2', barcode: 'PKG-AMTA-20312', weight: 9.3,  length: 45, width: 35, height: 25, workflow_key: 'quality-gate',      workflow_version: 2, execution_status: 'COMPLETED', lane_name: 'Pass Lane', execution_path: 'Inspect Package→Check Weight→Verify Dimensions→Pass Lane', scanned_at: '2026-05-12T08:05:33Z' },
      { id: 2003, instance_id: 203, scanner_id: 'SC-4', barcode: 'PKG-AMTA-20313', weight: 22.4, length: 70, width: 60, height: 50, workflow_key: 'dimension-check',   workflow_version: 1, execution_status: 'COMPLETED', lane_name: 'Accept Lane', execution_path: 'Scan Package→Validate Measurements→Accept Lane', scanned_at: '2026-05-12T08:19:47Z' },
      { id: 2004, instance_id: 204, scanner_id: 'SC-1', barcode: 'PKG-AMTA-20314', weight: 14.8, length: 58, width: 44, height: 36, workflow_key: 'weight-validation', workflow_version: 1, execution_status: 'COMPLETED', lane_name: 'Accept Lane', execution_path: 'Scan Package→Validate Measurements→Accept Lane', scanned_at: '2026-05-12T08:41:22Z' },
      { id: 2005, instance_id: 205, scanner_id: 'SC-2', barcode: 'PKG-AMTA-20315', weight: 0.6,  length: 10, width: 7,  height: 4,  workflow_key: 'quality-gate',      workflow_version: 2, execution_status: 'COMPLETED', lane_name: 'Pass Lane', execution_path: 'Inspect Package→Check Weight→Verify Dimensions→Pass Lane', scanned_at: '2026-05-12T09:10:05Z' },
      { id: 2006, instance_id: 206, scanner_id: 'SC-4', barcode: 'PKG-AMTA-20316', weight: 31.5, length: 90, width: 70, height: 60, workflow_key: 'dimension-check',   workflow_version: 1, execution_status: 'COMPLETED', lane_name: 'Reject Lane', execution_path: 'Scan Package→Validate Measurements→Reject Lane', scanned_at: '2026-05-12T09:28:49Z' },
      { id: 2007, instance_id: 207, scanner_id: 'SC-1', barcode: 'PKG-AMTA-20317', weight: 7.2,  length: 36, width: 27, height: 22, workflow_key: 'weight-validation', workflow_version: 1, execution_status: 'COMPLETED', lane_name: 'Accept Lane', execution_path: 'Scan Package→Validate Measurements→Accept Lane', scanned_at: '2026-05-12T09:55:18Z' },
      { id: 2008, instance_id: 208, scanner_id: 'SC-2', barcode: 'PKG-AMTA-20318', weight: 18.9, length: 65, width: 52, height: 44, workflow_key: 'quality-gate',      workflow_version: 2, execution_status: 'COMPLETED', lane_name: 'Fail Lane', execution_path: 'Inspect Package→Check Weight→Verify Dimensions→Fail Lane', scanned_at: '2026-05-12T10:12:44Z' },
      { id: 2009, instance_id: 209, scanner_id: 'SC-4', barcode: 'PKG-AMTA-20319', weight: 4.3,  length: 24, width: 18, height: 14, workflow_key: 'dimension-check',   workflow_version: 1, execution_status: 'COMPLETED', lane_name: 'Accept Lane', execution_path: 'Scan Package→Validate Measurements→Accept Lane', scanned_at: '2026-05-12T10:44:02Z' },
      { id: 2010, instance_id: 210, scanner_id: 'SC-1', barcode: 'PKG-AMTA-20320', weight: 12.6, length: 52, width: 40, height: 32, workflow_key: 'weight-validation', workflow_version: 1, execution_status: 'FAILED', fail_reason: 'Scale communication error — data loss detected', execution_path: 'Scan Package', scanned_at: '2026-05-12T11:08:31Z' },
      { id: 2011, instance_id: 211, scanner_id: 'SC-2', barcode: 'PKG-AMTA-20321', weight: 2.9,  length: 18, width: 14, height: 10, workflow_key: 'quality-gate',      workflow_version: 2, execution_status: 'COMPLETED', lane_name: 'Pass Lane', execution_path: 'Inspect Package→Check Weight→Verify Dimensions→Pass Lane', scanned_at: '2026-05-11T13:22:17Z' },
      { id: 2012, instance_id: 212, scanner_id: 'SC-4', barcode: 'PKG-AMTA-20322', weight: 8.7,  length: 42, width: 33, height: 26, workflow_key: 'dimension-check',   workflow_version: 1, execution_status: 'COMPLETED', lane_name: 'Accept Lane', execution_path: 'Scan Package→Validate Measurements→Accept Lane', scanned_at: '2026-05-11T14:55:44Z' },
      { id: 2013, instance_id: 213, scanner_id: 'SC-1', barcode: 'PKG-AMTA-20323', weight: 26.3, length: 82, width: 64, height: 52, workflow_key: 'weight-validation', workflow_version: 1, execution_status: 'COMPLETED', lane_name: 'Reject Lane', execution_path: 'Scan Package→Validate Measurements→Reject Lane', scanned_at: '2026-05-11T16:33:29Z' },
      { id: 2014, instance_id: 214, scanner_id: 'SC-2', barcode: 'PKG-AMTA-20324', weight: 6.8,  length: 34, width: 26, height: 20, workflow_key: 'quality-gate',      workflow_version: 2, execution_status: 'COMPLETED', lane_name: 'Pass Lane', execution_path: 'Inspect Package→Check Weight→Verify Dimensions→Pass Lane', scanned_at: '2026-05-11T17:10:52Z' },
      { id: 2015, instance_id: 215, scanner_id: 'SC-4', barcode: 'PKG-AMTA-20325', weight: 11.4, length: 50, width: 38, height: 30, workflow_key: 'dimension-check',   workflow_version: 1, execution_status: 'FAILED', fail_reason: 'Laser sensor malfunction — retry required', execution_path: 'Scan Package→Validate Measurements', scanned_at: '2026-05-10T10:19:08Z' },
      { id: 2016, instance_id: 216, scanner_id: 'SC-1', barcode: 'PKG-AMTA-20326', weight: 3.5,  length: 20, width: 15, height: 12, workflow_key: 'weight-validation', workflow_version: 1, execution_status: 'COMPLETED', lane_name: 'Accept Lane', execution_path: 'Scan Package→Validate Measurements→Accept Lane', scanned_at: '2026-05-10T11:46:37Z' },
      { id: 2017, instance_id: 217, scanner_id: 'SC-2', barcode: 'PKG-AMTA-20327', weight: 15.7, length: 60, width: 48, height: 38, workflow_key: 'quality-gate',      workflow_version: 2, execution_status: 'COMPLETED', lane_name: 'Pass Lane', execution_path: 'Inspect Package→Check Weight→Verify Dimensions→Pass Lane', scanned_at: '2026-05-09T09:34:15Z' },
      { id: 2018, instance_id: 218, scanner_id: 'SC-4', barcode: 'PKG-AMTA-20328', weight: 20.2, length: 74, width: 58, height: 47, workflow_key: 'dimension-check',   workflow_version: 1, execution_status: 'COMPLETED', lane_name: 'Reject Lane', execution_path: 'Scan Package→Validate Measurements→Reject Lane', scanned_at: '2026-05-09T10:57:40Z' },
      { id: 2019, instance_id: 219, scanner_id: 'SC-1', barcode: 'PKG-AMTA-20329', weight: 5.9,  length: 32, width: 24, height: 18, workflow_key: 'weight-validation', workflow_version: 1, execution_status: 'COMPLETED', lane_name: 'Accept Lane', execution_path: 'Scan Package→Validate Measurements→Accept Lane', scanned_at: '2026-05-08T14:23:59Z' },
      { id: 2020, instance_id: 220, scanner_id: 'SC-2', barcode: 'PKG-AMTA-20330', weight: 10.5, length: 48, width: 36, height: 29, workflow_key: 'quality-gate',      workflow_version: 2, execution_status: 'COMPLETED', lane_name: 'Fail Lane', execution_path: 'Inspect Package→Check Weight→Verify Dimensions→Fail Lane', scanned_at: '2026-05-07T12:11:22Z' },
    ],
  },

  /* ════════════════ MERIL ════════════════════════════════════════ */
  meril: {
    workflows: [
      { workflow_key: 'weight-validation', version: 1, is_active: true,  description: 'Meril inbound weight validation — 30 kg ceiling, hazmat excluded.', bpmn_xml: BPMN_TWO_OUTCOME, created_at: '2025-01-18T10:00:00Z', updated_at: '2025-01-18T10:00:00Z' },
      { workflow_key: 'barcode-routing',   version: 1, is_active: false, description: 'Initial barcode routing — replaced by v2 with 3-lane support.', bpmn_xml: BPMN_ROUTING, created_at: '2025-01-30T09:00:00Z', updated_at: '2025-01-30T09:00:00Z' },
      { workflow_key: 'barcode-routing',   version: 2, is_active: true,  description: 'Full 3-lane routing: Express, Standard, Return — with override support.', bpmn_xml: BPMN_ROUTING, created_at: '2025-03-05T11:00:00Z', updated_at: '2026-03-01T08:00:00Z' },
      { workflow_key: 'container-sorting', version: 1, is_active: true,  description: 'Sorts containers into zone bins by size and destination code.', bpmn_xml: BPMN_ROUTING, created_at: '2025-02-25T14:00:00Z', updated_at: '2025-04-15T10:00:00Z' },
      { workflow_key: 'express-lane',      version: 1, is_active: true,  description: 'Fast-track processing for priority packages — sub-5s SLA.', bpmn_xml: BPMN_TWO_OUTCOME, created_at: '2025-03-10T08:30:00Z', updated_at: '2025-11-20T09:00:00Z' },
      { workflow_key: 'express-lane',      version: 2, is_active: false, description: 'Express lane v2 — in test, not yet deployed to production.', bpmn_xml: BPMN_TWO_OUTCOME, created_at: '2026-05-01T12:00:00Z', updated_at: '2026-05-01T12:00:00Z' },
    ],
    scanners: [
      { scanner_id: 'SC-1', status: true },
      { scanner_id: 'SC-2', status: true },
      { scanner_id: 'SC-3', status: true },
      { scanner_id: 'SC-4', status: true },
      { scanner_id: 'SC-5', status: true },
    ],
    configs: {
      'SC-1': { scanner_plc_id: 'SC-1', workflow_key: 'weight-validation', version: 1, status: true, created_at: '2025-02-10T08:00:00Z' },
      'SC-2': { scanner_plc_id: 'SC-2', workflow_key: 'barcode-routing',   version: 2, status: true, created_at: '2025-03-10T10:00:00Z' },
      'SC-3': { scanner_plc_id: 'SC-3', workflow_key: 'container-sorting', version: 1, status: true, created_at: '2025-03-01T09:00:00Z' },
      'SC-4': { scanner_plc_id: 'SC-4', workflow_key: 'express-lane',      version: 1, status: true, created_at: '2025-03-15T11:00:00Z' },
      'SC-5': null,
    },
    scanEvents: [
      { id: 3001, instance_id: 301, scanner_id: 'SC-1', barcode: 'PKG-MERL-30511', weight: 4.8,  length: 25, width: 20, height: 12, workflow_key: 'weight-validation', workflow_version: 1, execution_status: 'COMPLETED', lane_name: 'Accept Lane', execution_path: 'Scan Package→Validate Measurements→Accept Lane', scanned_at: '2026-05-12T07:40:18Z' },
      { id: 3002, instance_id: 302, scanner_id: 'SC-2', barcode: 'PKG-MERL-30512', weight: 6.5,  length: 35, width: 25, height: 18, workflow_key: 'barcode-routing',   workflow_version: 2, execution_status: 'COMPLETED', lane_name: 'Express Lane', execution_path: 'Read Barcode→Decode Routing→Express Lane', scanned_at: '2026-05-12T07:55:44Z' },
      { id: 3003, instance_id: 303, scanner_id: 'SC-3', barcode: 'PKG-MERL-30513', weight: 11.2, length: 50, width: 40, height: 30, workflow_key: 'container-sorting', workflow_version: 1, execution_status: 'COMPLETED', lane_name: 'Standard Lane', execution_path: 'Read Barcode→Decode Routing→Standard Lane', scanned_at: '2026-05-12T08:10:23Z' },
      { id: 3004, instance_id: 304, scanner_id: 'SC-4', barcode: 'PKG-MERL-30514', weight: 2.1,  length: 14, width: 10, height: 7,  workflow_key: 'express-lane',      workflow_version: 1, execution_status: 'COMPLETED', lane_name: 'Accept Lane', execution_path: 'Scan Package→Validate Measurements→Accept Lane', scanned_at: '2026-05-12T08:24:05Z' },
      { id: 3005, instance_id: 305, scanner_id: 'SC-1', barcode: 'PKG-MERL-30515', weight: 17.6, length: 64, width: 50, height: 40, workflow_key: 'weight-validation', workflow_version: 1, execution_status: 'COMPLETED', lane_name: 'Accept Lane', execution_path: 'Scan Package→Validate Measurements→Accept Lane', scanned_at: '2026-05-12T08:47:38Z' },
      { id: 3006, instance_id: 306, scanner_id: 'SC-2', barcode: 'PKG-MERL-30516', weight: 8.3,  length: 42, width: 33, height: 26, workflow_key: 'barcode-routing',   workflow_version: 2, execution_status: 'COMPLETED', lane_name: 'Standard Lane', execution_path: 'Read Barcode→Decode Routing→Standard Lane', scanned_at: '2026-05-12T09:02:11Z' },
      { id: 3007, instance_id: 307, scanner_id: 'SC-3', barcode: 'PKG-MERL-30517', weight: 5.4,  length: 28, width: 22, height: 16, workflow_key: 'container-sorting', workflow_version: 1, execution_status: 'COMPLETED', lane_name: 'Express Lane', execution_path: 'Read Barcode→Decode Routing→Express Lane', scanned_at: '2026-05-12T09:18:50Z' },
      { id: 3008, instance_id: 308, scanner_id: 'SC-4', barcode: 'PKG-MERL-30518', weight: 0.9,  length: 9,  width: 7,  height: 5,  workflow_key: 'express-lane',      workflow_version: 1, execution_status: 'COMPLETED', lane_name: 'Accept Lane', execution_path: 'Scan Package→Validate Measurements→Accept Lane', scanned_at: '2026-05-12T09:41:33Z' },
      { id: 3009, instance_id: 309, scanner_id: 'SC-1', barcode: 'PKG-MERL-30519', weight: 28.7, length: 85, width: 68, height: 55, workflow_key: 'weight-validation', workflow_version: 1, execution_status: 'COMPLETED', lane_name: 'Reject Lane', execution_path: 'Scan Package→Validate Measurements→Reject Lane', scanned_at: '2026-05-12T10:05:49Z' },
      { id: 3010, instance_id: 310, scanner_id: 'SC-2', barcode: 'PKG-MERL-30520', weight: 7.1,  length: 38, width: 29, height: 22, workflow_key: 'barcode-routing',   workflow_version: 2, execution_status: 'FAILED', fail_reason: 'Barcode checksum mismatch — unable to decode destination', execution_path: 'Read Barcode→Decode Routing', scanned_at: '2026-05-12T10:22:04Z' },
      { id: 3011, instance_id: 311, scanner_id: 'SC-3', barcode: 'PKG-MERL-30521', weight: 13.5, length: 56, width: 44, height: 35, workflow_key: 'container-sorting', workflow_version: 1, execution_status: 'COMPLETED', lane_name: 'Return Lane', execution_path: 'Read Barcode→Decode Routing→Return Lane', scanned_at: '2026-05-12T10:48:17Z' },
      { id: 3012, instance_id: 312, scanner_id: 'SC-4', barcode: 'PKG-MERL-30522', weight: 3.7,  length: 21, width: 16, height: 12, workflow_key: 'express-lane',      workflow_version: 1, execution_status: 'COMPLETED', lane_name: 'Accept Lane', execution_path: 'Scan Package→Validate Measurements→Accept Lane', scanned_at: '2026-05-11T14:10:38Z' },
      { id: 3013, instance_id: 313, scanner_id: 'SC-1', barcode: 'PKG-MERL-30523', weight: 10.4, length: 47, width: 37, height: 29, workflow_key: 'weight-validation', workflow_version: 1, execution_status: 'COMPLETED', lane_name: 'Accept Lane', execution_path: 'Scan Package→Validate Measurements→Accept Lane', scanned_at: '2026-05-11T15:26:52Z' },
      { id: 3014, instance_id: 314, scanner_id: 'SC-2', barcode: 'PKG-MERL-30524', weight: 9.6,  length: 46, width: 36, height: 28, workflow_key: 'barcode-routing',   workflow_version: 2, execution_status: 'COMPLETED', lane_name: 'Express Lane', execution_path: 'Read Barcode→Decode Routing→Express Lane', scanned_at: '2026-05-11T16:44:19Z' },
      { id: 3015, instance_id: 315, scanner_id: 'SC-3', barcode: 'PKG-MERL-30525', weight: 19.8, length: 70, width: 55, height: 44, workflow_key: 'container-sorting', workflow_version: 1, execution_status: 'FAILED', fail_reason: 'Conveyor jam detected — emergency stop triggered', execution_path: 'Read Barcode→Decode Routing', scanned_at: '2026-05-10T09:11:30Z' },
      { id: 3016, instance_id: 316, scanner_id: 'SC-4', barcode: 'PKG-MERL-30526', weight: 1.6,  length: 12, width: 9,  height: 6,  workflow_key: 'express-lane',      workflow_version: 1, execution_status: 'COMPLETED', lane_name: 'Accept Lane', execution_path: 'Scan Package→Validate Measurements→Accept Lane', scanned_at: '2026-05-10T10:33:07Z' },
      { id: 3017, instance_id: 317, scanner_id: 'SC-1', barcode: 'PKG-MERL-30527', weight: 14.9, length: 60, width: 46, height: 37, workflow_key: 'weight-validation', workflow_version: 1, execution_status: 'COMPLETED', lane_name: 'Accept Lane', execution_path: 'Scan Package→Validate Measurements→Accept Lane', scanned_at: '2026-05-10T11:58:44Z' },
      { id: 3018, instance_id: 318, scanner_id: 'SC-2', barcode: 'PKG-MERL-30528', weight: 6.2,  length: 33, width: 25, height: 19, workflow_key: 'barcode-routing',   workflow_version: 2, execution_status: 'COMPLETED', lane_name: 'Standard Lane', execution_path: 'Read Barcode→Decode Routing→Standard Lane', scanned_at: '2026-05-09T08:30:21Z' },
      { id: 3019, instance_id: 319, scanner_id: 'SC-3', barcode: 'PKG-MERL-30529', weight: 8.8,  length: 43, width: 34, height: 27, workflow_key: 'container-sorting', workflow_version: 1, execution_status: 'COMPLETED', lane_name: 'Standard Lane', execution_path: 'Read Barcode→Decode Routing→Standard Lane', scanned_at: '2026-05-09T09:47:55Z' },
      { id: 3020, instance_id: 320, scanner_id: 'SC-4', barcode: 'PKG-MERL-30530', weight: 4.5,  length: 24, width: 19, height: 14, workflow_key: 'express-lane',      workflow_version: 1, execution_status: 'COMPLETED', lane_name: 'Accept Lane', execution_path: 'Scan Package→Validate Measurements→Accept Lane', scanned_at: '2026-05-08T15:15:09Z' },
    ],
  },
};

/* ── Dashboard summary per tenant ────────────────────────────────── */
export function getDashboardSummary(tenantId: string): object {
  const data = TENANT_DATA[tenantId];
  if (!data) return { total_workflows: 0, active_workflows: 0, total_scanners: 0, mapped_scanners: 0, total_workflow_instances: 0 };
  const keys = new Set(data.workflows.map(w => w.workflow_key));
  const activeKeys = new Set(data.workflows.filter(w => w.is_active).map(w => w.workflow_key));
  const mapped = Object.values(data.configs).filter(c => c !== null).length;
  return {
    total_workflows:          keys.size,
    active_workflows:         activeKeys.size,
    total_scanners:           data.scanners.length,
    mapped_scanners:          mapped,
    total_workflow_instances: data.scanEvents.length + 3,
  };
}
