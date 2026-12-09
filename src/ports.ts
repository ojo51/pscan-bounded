const PORT_MIN = 1;
const PORT_MAX = 65535;

export interface PortRange {
  start: number;
  end: number;
}

export function parsePortRange(spec: string): PortRange {
  const trimmed = spec.trim();
  if (trimmed.length === 0) {
    throw new Error("empty port spec");
  }
  const parts = trimmed.split("-");
  if (parts.length > 2) {
    throw new Error(`bad port range: ${spec}`);
  }
  const start = Number(parts[0]);
  const end = parts.length === 2 ? Number(parts[1]) : start;
  if (!Number.isInteger(start) || !Number.isInteger(end)) {
    throw new Error(`ports must be whole numbers: ${spec}`);
  }
  if (start < PORT_MIN || end > PORT_MAX) {
    throw new Error(`ports must sit in ${PORT_MIN}-${PORT_MAX}`);
  }
  if (start > end) {
    throw new Error(`range starts after it ends: ${spec}`);
  }
  return { start, end };
}

export function expandPorts(specs: string[]): number[] {
  const seen = new Set<number>();
  for (const spec of specs) {
    const range = parsePortRange(spec);
    for (let port = range.start; port <= range.end; port += 1) {
      seen.add(port);
    }
  }
  return [...seen].sort((a, b) => a - b);
}

export function parseConcurrency(raw: string): number {
  const value = Number(raw);
  if (!Number.isInteger(value) || value < 1 || value > 1024) {
    throw new Error("concurrency must be a whole number in 1-1024");
  }
  return value;
}
