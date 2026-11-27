export type AppSection = 'datacenter' | 'object-models';
export type DepthLevel = 1 | 2 | 3;
export type InfraDomain = 'compute' | 'storage' | 'network' | 'backup' | 'identity';
export type FlowCategory = 'network' | 'storage' | 'backup' | 'identity';
export type StorageProtocol = 'fc' | 'iscsi';

export type HardwareIconKey =
  | 'windows'
  | 'linux'
  | 'vmware'
  | 'hyperv'
  | 'tor-switch'
  | 'router'
  | 'firewall'
  | 'san-switch'
  | 'san-array'
  | 'nas'
  | 'backup-server'
  | 'storage-node'
  | 'dedup-vault'
  | 'ad-dc'
  | 'm365-cloud'
  | 'cpu'
  | 'disk'
  | 'nic'
  | 'shield'
  | 'database'
  | 'layers'
  | 'terminal';

export interface PortSpec {
  id: string;
  label: string;
  kind: 'rj45' | 'sfp' | 'fc' | 'cloud';
  speed: string;
  status: 'up' | 'standby' | 'down';
}

export interface InventoryGroup {
  groupName: string;
  items: string[];
}

export interface CollectionTrap {
  title: string;
  detail: string;
}

export interface DeviceInspectionData {
  id: string;
  name: string;
  subtitle: string;
  domain: InfraDomain;
  isFullDeepDive?: boolean;
  comingNextNote?: string;
  inventory: InventoryGroup[];
  connectionsSummary: {
    overview: string;
    upstream: string[];
    downstream: string[];
    protocolsAndPorts: string[];
  };
  collectionDetails: {
    primaryMethod: string;
    commandsOrEndpoints: { label: string; value: string }[];
    rawFormat: string;
    traps: CollectionTrap[];
  };
}

export interface DataCenterDevice extends DeviceInspectionData {
  zoneId: InfraDomain;
  drillDownId: string;
  iconKey: HardwareIconKey;
  x: number;
  y: number;
  w: number;
  h: number;
  ports: PortSpec[];
  statusLabel: string;
  collectionBadge: string;
  rawOutputTag: string;
  trapBadge?: string;
  dimInProtocol?: StorageProtocol;
}

export interface DataCenterZone {
  id: InfraDomain;
  title: string;
  subtitle: string;
  x: number;
  y: number;
  w: number;
  h: number;
  pillarTitle: string;
  pillarSummary: string;
  pillarExamples: string[];
  leadDeviceId: string;
}

export interface DataCenterPillarFlow {
  id: string;
  fromZone: InfraDomain;
  toZone: InfraDomain;
  label: string;
  flowCategory: FlowCategory;
  bidirectional?: boolean;
  curveOffset?: number;
}

export interface DataCenterLink {
  id: string;
  fromId: string;
  toId: string;
  fromSide?: 'left' | 'right' | 'top' | 'bottom';
  toSide?: 'left' | 'right' | 'top' | 'bottom';
  fromPort: string;
  toPort: string;
  flowCategory: FlowCategory;
  protocolMode: 'always' | 'fc' | 'iscsi';
  speed: string;
  protocolLabel: string;
  iscsiProtocolLabel?: string;
  deepCollectionTag?: string;
  failoverNote: string;
  bidirectional?: boolean;
  curveOffset?: number;
}

// ============================================================================
// DEVICE #1: COMPLETE WINDOWS SERVER WORKBENCH TYPES
// ============================================================================

export type WinSubView = 'architecture' | 'reports' | 'troubleshooter' | 'traps';

export interface WinNode5TabData {
  id: string;
  name: string;
  subtitle: string;
  domain: InfraDomain;
  layerLabel?: string;
  whatItIs: {
    summary: string;
    attributes: string[];
    clientInsight: string;
    insightCategory: 'FinOps' | 'SecOps' | 'InfraOps';
  };
  commandsAndRaw: {
    commands: { label: string; cmd: string; privilege: string; scope?: string }[];
    rawFilePattern: string;
    syntheticFileName: string;
    syntheticRawSnippet: string;
  };
  parsingAndFormulas: {
    formulas: { name: string; expression: string; example: string }[];
    normalizations: string[];
  };
  reportAndJoins: {
    sheetNumber: number;
    sheetName: string;
    filterKey: string;
    joinKeys: string[];
    upstream: string[];
    downstream: string[];
  };
  traps: {
    id: string;
    title: string;
    severity: 'critical' | 'warning';
    detail: string;
    check: string;
  }[];
}

export interface WinArchGroup {
  id: string;
  title: string;
  subtitle: string;
  domain: InfraDomain;
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface WinArchNode {
  id: string;
  name: string;
  badge: string;
  iscsiBadge?: string;
  domain: InfraDomain;
  iconKey: HardwareIconKey;
  x: number;
  y: number;
  w: number;
  h: number;
  ports?: PortSpec[];
  dimInProtocol?: StorageProtocol;
  isMpioNode?: boolean;
  isHbaNode?: boolean;
  isNicNode?: boolean;
  collectionBadge?: string;
  rawTag?: string;
  trapTag?: string;
  inspection: WinNode5TabData;
}

export interface WinArchLink {
  id: string;
  fromId: string;
  toId: string;
  fromSide?: 'left' | 'right' | 'top' | 'bottom';
  toSide?: 'left' | 'right' | 'top' | 'bottom';
  label: string;
  iscsiLabel?: string;
  protocolMode: 'always' | 'fc' | 'iscsi';
  flowCategory: FlowCategory;
  speed?: string;
  bidirectional?: boolean;
  cuttable?: boolean;
  hbaPath?: 'A' | 'B';
  curveOffset?: number;
  inspection: WinNode5TabData;
}

export interface WinFlowTourStep {
  id: string;
  title: string;
  narration: string;
  badgeText: string;
  activeNodeIds: string[];
  activeLinkIds: string[];
  protocolOverride?: StorageProtocol;
  keyCommandOrFormula: string;
}

export interface WinFlowTour {
  id: string;
  number: number;
  shortTitle: string;
  title: string;
  domain: InfraDomain;
  defaultProtocol?: StorageProtocol;
  steps: WinFlowTourStep[];
}

export interface ReportHeaderRow {
  id: string;
  reportName: string;
  mainCategory: string;
  reportColumnName: string;
  rawLogField: string;
  command: string;
  rawFileName: string;
  transformationLogic: string;
  drillDownTarget: string;
  drillDownSheet?: number;
  clientInsight: string;
  sampleValue: string;
  syntheticSnippet: string;
}

export interface ReportSampleColumn {
  key: string;
  label: string;
  linkToSheet?: number;
  filterKey?: string;
}

export interface ReportSheetSpec {
  sheetNumber: number;
  id: string;
  name: string;
  shortName: string;
  description: string;
  commands: string[];
  rawFiles: string[];
  sampleColumns: ReportSampleColumn[];
  sampleRows: Record<string, string>[];
  headers: ReportHeaderRow[];
}

export type DiscrepancyType = 'A' | 'B' | 'C' | 'D';
export type TroubleshootingStage = 'report' | 'database' | 'parser' | 'raw' | 'command';

export interface TroubleshootingStageEvidence {
  stage: TroubleshootingStage;
  title: string;
  artifactLabel: string;
  snippet: string;
  finding: string;
  isRootCause?: boolean;
}

export interface TroubleshootingTicket {
  id: string;
  number: number;
  title: string;
  shortTitle: string;
  symptom: string;
  clientComplaint: string;
  correctType: DiscrepancyType;
  stages: TroubleshootingStageEvidence[];
  mentorExplanation: string;
  whyNotFirstCheck: string;
  fixAction: string;
}

export interface WinTrapReference {
  id: string;
  category: string;
  title: string;
  severity: 'critical' | 'warning';
  detail: string;
  engineeringRule: string;
  verificationCommand: string;
  relatedNodeId: string;
  relatedSheetNumber: number;
}

// ============================================================================
// TAB 2: SIMPLE OBJECT MODELS (ARROWS.APP STYLE)
// ============================================================================

export interface ObjectModelNode {
  id: string;
  label: string;
  category: InfraDomain;
  x: number;
  y: number;
  whatItIs: string;
  primaryKey?: string;
}

export interface ObjectModelEdge {
  id: string;
  from: string;
  to: string;
  joinKey: string;
  cardinality?: '1:1' | '1:N' | 'N:1' | 'M:N';
  curve?: number;
}

export interface SimpleObjectModelGraph {
  id: string;
  name: string;
  shortName: string;
  domain: InfraDomain;
  isComplete?: boolean;
  summary: string;
  canvasWidth: number;
  canvasHeight: number;
  nodes: ObjectModelNode[];
  edges: ObjectModelEdge[];
}
