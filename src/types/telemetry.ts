export type PrivilegeTier = "standard" | "elevated";

export type CaptureMode = "socketTableOnly" | "rawSocketActive";

export type AppProtocol =
  | "https"
  | "http"
  | "dns"
  | "quic"
  | "ssh"
  | "ntp"
  | "rawTcp"
  | "rawUdp";

export type AlertSeverity = "info" | "high" | "critical";

export type AnomalyKind =
  | "cpuSpike"
  | "memorySurge"
  | "uncommonPort"
  | "idleExfiltration";

export interface ProtocolShare {
  protocol: AppProtocol;
  bytes: number;
  percent: number;
}

export interface ConnectionFlow {
  flowId: string;
  pid: number;
  processName: string;
  protocol: AppProtocol;
  transport: string;
  localAddr: string;
  localPort: number;
  remoteAddr: string;
  remotePort: number;
  domain: string | null;
  countryCode: string;
  countryName: string;
  lat: number;
  lon: number;
  isPrivate: boolean;
  bytesUpPerSec: number;
  bytesDownPerSec: number;
  totalBytes: number;
  isFlagged: boolean;
}

export interface ProcessSummary {
  pid: number;
  name: string;
  exePath: string;
  cpuPercent: number;
  memoryBytes: number;
  netUpBytesPerSec: number;
  netDownBytesPerSec: number;
  totalSessionBytes: number;
  activeSockets: number;
  isProtected: boolean;
  isQuarantined: boolean;
  primaryDomain: string | null;
  primaryCountry: string | null;
  protocolBreakdown: ProtocolShare[];
}

export interface AnomalyAlert {
  id: string;
  seq: number;
  timestampMs: number;
  pid: number;
  processName: string;
  exePath: string;
  severity: AlertSeverity;
  kind: AnomalyKind;
  title: string;
  detail: string;
  remoteAddr: string | null;
  remotePort: number | null;
  countryCode: string | null;
}

export interface QuarantineEntry {
  ruleId: string;
  processName: string;
  exePath: string;
  createdAtMs: number;
  outboundRuleName: string;
  inboundRuleName: string;
  isSimulated: boolean;
}

export interface RecorderTickMeta {
  seq: number;
  timestampMs: number;
  systemCpuPercent: number;
  totalNetBytesPerSec: number;
  hasAnomaly: boolean;
  alertCount: number;
}

export interface TelemetrySnapshot {
  seq: number;
  timestampMs: number;
  privilegeTier: PrivilegeTier;
  captureMode: CaptureMode;
  privacyMaskEnabled: boolean;
  simulationActive: boolean;
  systemCpuPercent: number;
  memoryUsedBytes: number;
  memoryTotalBytes: number;
  userIdleSeconds: number;
  nadiosCpuPercent: number;
  nadiosMemoryBytes: number;
  totalNetUpBytesPerSec: number;
  totalNetDownBytesPerSec: number;
  protocolTotals: ProtocolShare[];
  processes: ProcessSummary[];
  flows: ConnectionFlow[];
  alerts: AnomalyAlert[];
  quarantines: QuarantineEntry[];
}
