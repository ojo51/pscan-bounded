import { Socket } from "node:net";

export type ScanState = "open" | "closed" | "timeout" | "error";

export interface ScanResult {
  port: number;
  state: ScanState;
  latencyMs: number;
}

export interface ScanOptions {
  host: string;
  ports: number[];
  concurrency: number;
  timeoutMs: number;
}

function classify(err: Error & { code?: string }): ScanState {
  if (err.code === "ECONNREFUSED") {
    return "closed";
  }
  if (err.code === "ETIMEDOUT") {
    return "timeout";
  }
  return "error";
}

function probe(host: string, port: number, timeoutMs: number): Promise<ScanResult> {
  return new Promise((resolve) => {
    const started = Date.now();
    const socket = new Socket();
    let settled = false;
    const finish = (state: ScanState): void => {
      if (settled) {
        return;
      }
      settled = true;
      socket.destroy();
      resolve({ port, state, latencyMs: Date.now() - started });
    };
    socket.setTimeout(timeoutMs);
    socket.once("connect", () => finish("open"));
    socket.once("timeout", () => finish("timeout"));
    socket.once("error", (err: Error & { code?: string }) => finish(classify(err)));
    socket.once("close", () => finish("error"));
    socket.connect(port, host);
  });
}

export async function scanPorts(options: ScanOptions): Promise<ScanResult[]> {
  const { host, ports, concurrency, timeoutMs } = options;
  const results: ScanResult[] = [];
  let cursor = 0;
  const worker = async (): Promise<void> => {
    while (cursor < ports.length) {
      const port = ports[cursor];
      cursor += 1;
      results.push(await probe(host, port, timeoutMs));
    }
  };
  const width = Math.max(1, Math.min(concurrency, ports.length));
  const workers: Promise<void>[] = [];
  for (let i = 0; i < width; i += 1) {
    workers.push(worker());
  }
  await Promise.all(workers);
  results.sort((a, b) => a.port - b.port);
  return results;
}

export function summarize(results: ScanResult[]): Record<ScanState, number> {
  const counts: Record<ScanState, number> = { open: 0, closed: 0, timeout: 0, error: 0 };
  for (const result of results) {
    counts[result.state] += 1;
  }
  return counts;
}
