import { parseArgs } from "node:util";
import { expandPorts, parseConcurrency } from "./ports.ts";
import { scanPorts } from "./scan.ts";

const USAGE = [
  "usage: pscan <host> --ports <spec> [options]",
  "",
  "  --ports <spec>      single port, start-end, or comma list (required)",
  "  --concurrency <n>   sockets in flight, 1..1024 (default 32)",
  "  --timeout <ms>      per-port timeout, 1..60000 (default 750)",
  "  --open-only         hide closed, timeout, and error ports",
  "  -h, --help          show this text",
].join("\n");

function parseTimeout(raw: string): number {
  const value = Number(raw);
  if (!Number.isInteger(value) || value < 1 || value > 60000) {
    throw new Error("timeout must be a whole number in 1-60000 ms");
  }
  return value;
}

function parseCli(argv: string[]) {
  return parseArgs({
    args: argv,
    allowPositionals: true,
    options: {
      ports: { type: "string" },
      concurrency: { type: "string", default: "32" },
      timeout: { type: "string", default: "750" },
      "open-only": { type: "boolean", default: false },
      help: { type: "boolean", short: "h", default: false },
    },
  });
}

async function main(argv: string[]): Promise<number> {
  let parsed: ReturnType<typeof parseCli>;
  try {
    parsed = parseCli(argv);
  } catch (err) {
    process.stderr.write(`${(err as Error).message}\n`);
    return 1;
  }
  const { values, positionals } = parsed;
  if (values.help) {
    process.stdout.write(`${USAGE}\n`);
    return 0;
  }
  const host = positionals[0];
  if (host === undefined) {
    process.stderr.write(`missing host\n${USAGE}\n`);
    return 1;
  }
  if (values.ports === undefined) {
    process.stderr.write(`missing --ports\n${USAGE}\n`);
    return 1;
  }
  let ports: number[];
  let concurrency: number;
  let timeoutMs: number;
  try {
    ports = expandPorts(values.ports.split(","));
    concurrency = parseConcurrency(values.concurrency);
    timeoutMs = parseTimeout(values.timeout);
  } catch (err) {
    process.stderr.write(`${(err as Error).message}\n`);
    return 1;
  }
  try {
    const results = await scanPorts({ host, ports, concurrency, timeoutMs });
    for (const result of results) {
      if (values["open-only"] && result.state !== "open") {
        continue;
      }
      process.stdout.write(`${result.port} ${result.state} ${result.latencyMs}ms\n`);
    }
  } catch (err) {
    process.stderr.write(`scan failed: ${(err as Error).message}\n`);
    return 2;
  }
  return 0;
}

process.exitCode = await main(process.argv.slice(2));
