import type { AppProtocol } from "../types/telemetry";

export function formatBytesPerSec(bytesPerSec: number): string {
  if (!Number.isFinite(bytesPerSec) || bytesPerSec <= 0) {
    return "0 B/s";
  }
  if (bytesPerSec < 1024) {
    return `${Math.round(bytesPerSec)} B/s`;
  }
  const kb = bytesPerSec / 1024;
  if (kb < 1024) {
    return `${kb < 10 ? kb.toFixed(1) : Math.round(kb)} KB/s`;
  }
  const mb = kb / 1024;
  if (mb < 1024) {
    return `${mb.toFixed(mb < 10 ? 2 : 1)} MB/s`;
  }
  const gb = mb / 1024;
  return `${gb.toFixed(2)} GB/s`;
}

export function formatTotalBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) {
    return "0 B";
  }
  const units = ["B", "KB", "MB", "GB", "TB"];
  let value = bytes;
  let unitIdx = 0;
  while (value >= 1024 && unitIdx < units.length - 1) {
    value /= 1024;
    unitIdx += 1;
  }
  if (unitIdx === 0) {
    return `${Math.round(value)} B`;
  }
  return `${value.toFixed(value < 10 ? 2 : 1)} ${units[unitIdx]}`;
}

export function formatGigabytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) {
    return "0.0";
  }
  return (bytes / (1024 * 1024 * 1024)).toFixed(1);
}

export function formatDurationCompact(totalSeconds: number): string {
  const secs = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(secs / 60);
  const rem = secs % 60;
  return `${String(mins).padStart(2, "0")}:${String(rem).padStart(2, "0")}`;
}

export function formatRewindOffset(secondsBack: number): string {
  const secs = Math.max(0, Math.floor(secondsBack));
  const mins = Math.floor(secs / 60);
  const rem = secs % 60;
  return `-${String(mins).padStart(2, "0")}m ${String(rem).padStart(2, "0")}s`;
}

export function maskIpForPrivacy(ip: string, enabled: boolean): string {
  if (!enabled || !ip || ip === "LAN" || ip === "*") {
    return ip;
  }
  const v4 = ip.split(".");
  if (v4.length === 4) {
    return `${v4[0]}.xxx.xxx.${v4[3]}`;
  }
  if (ip.includes(":")) {
    const v6 = ip.split(":");
    if (v6.length >= 3) {
      return `${v6[0]}:xxxx:xxxx:${v6[v6.length - 1]}`;
    }
  }
  return ip;
}

export function clampScrubberIndex(ratio: number, length: number): number {
  if (length <= 0) {
    return 0;
  }
  const clamped = Math.min(1, Math.max(0, ratio));
  return Math.min(length - 1, Math.floor(clamped * length));
}

export function protocolDisplayLabel(protocol: AppProtocol): string {
  switch (protocol) {
    case "https":
      return "HTTPS";
    case "http":
      return "HTTP";
    case "dns":
      return "DNS";
    case "quic":
      return "QUIC";
    case "ssh":
      return "SSH";
    case "ntp":
      return "NTP";
    case "rawTcp":
      return "Raw TCP";
    case "rawUdp":
      return "Raw UDP";
  }
}
