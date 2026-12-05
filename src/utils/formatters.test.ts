import { describe, expect, it } from "vitest";
import {
  clampScrubberIndex,
  formatBytesPerSec,
  formatDurationCompact,
  formatGigabytes,
  formatRewindOffset,
  formatTotalBytes,
  maskIpForPrivacy,
  protocolDisplayLabel,
} from "./formatters";

describe("formatters and cockpit scrubber math", () => {
  it("formats throughput rates stably across B/s, KB/s, MB/s, and GB/s", () => {
    expect(formatBytesPerSec(0)).toBe("0 B/s");
    expect(formatBytesPerSec(-42)).toBe("0 B/s");
    expect(formatBytesPerSec(512)).toBe("512 B/s");
    expect(formatBytesPerSec(4_608)).toBe("4.5 KB/s");
    expect(formatBytesPerSec(491_520)).toBe("480 KB/s");
    expect(formatBytesPerSec(1_572_864)).toBe("1.50 MB/s");
    expect(formatBytesPerSec(2 * 1024 * 1024 * 1024)).toBe("2.00 GB/s");
  });

  it("formats cumulative session quotas and gigabytes", () => {
    expect(formatTotalBytes(0)).toBe("0 B");
    expect(formatTotalBytes(1024 * 1024 * 42.8)).toBe("42.8 MB");
    expect(formatGigabytes(9.4 * 1024 * 1024 * 1024)).toBe("9.4");
  });

  it("formats idle durations and flight recorder rewind offsets", () => {
    expect(formatDurationCompact(4)).toBe("00:04");
    expect(formatDurationCompact(185)).toBe("03:05");
    expect(formatRewindOffset(252)).toBe("-04m 12s");
    expect(formatRewindOffset(-10)).toBe("-00m 00s");
  });

  it("masks IPv4 and IPv6 addresses deterministically only when enabled", () => {
    expect(maskIpForPrivacy("114.122.88.42", true)).toBe("114.xxx.xxx.42");
    expect(maskIpForPrivacy("114.122.88.42", false)).toBe("114.122.88.42");
    expect(maskIpForPrivacy("2001:4860:4860::8888", true)).toBe(
      "2001:xxxx:xxxx:8888"
    );
    expect(maskIpForPrivacy("LAN", true)).toBe("LAN");
  });

  it("clamps timeline scrubber indices safely within bounds", () => {
    expect(clampScrubberIndex(0.5, 0)).toBe(0);
    expect(clampScrubberIndex(-0.2, 900)).toBe(0);
    expect(clampScrubberIndex(0.5, 900)).toBe(450);
    expect(clampScrubberIndex(1.0, 900)).toBe(899);
    expect(clampScrubberIndex(1.5, 900)).toBe(899);
  });

  it("maps application protocol identifiers to clean uppercase labels", () => {
    expect(protocolDisplayLabel("https")).toBe("HTTPS");
    expect(protocolDisplayLabel("quic")).toBe("QUIC");
    expect(protocolDisplayLabel("dns")).toBe("DNS");
    expect(protocolDisplayLabel("rawTcp")).toBe("Raw TCP");
  });
});
