import { test } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:net";
import type { AddressInfo } from "node:net";
import { expandPorts, parseConcurrency, parsePortRange } from "../src/ports.ts";
import { scanPorts, summarize } from "../src/scan.ts";

test("parses a single port", () => {
  assert.deepEqual(parsePortRange("8080"), { start: 8080, end: 8080 });
});

test("parses an inclusive range", () => {
  assert.deepEqual(parsePortRange("8000-8002"), { start: 8000, end: 8002 });
});

test("rejects an inverted range", () => {
  assert.throws(() => parsePortRange("9000-8000"), /starts after/);
});

test("rejects ports above the ceiling", () => {
  assert.throws(() => parsePortRange("70000"), /sit in/);
});

test("expands, dedupes, and sorts specs", () => {
  assert.deepEqual(expandPorts(["8001-8002", "8000", "8002"]), [8000, 8001, 8002]);
});

test("bounds concurrency", () => {
  assert.equal(parseConcurrency("32"), 32);
  assert.throws(() => parseConcurrency("0"), /1-1024/);
  assert.throws(() => parseConcurrency("5000"), /1-1024/);
});

test("finds a listener that is up", async () => {
  const server = createServer((socket) => socket.end());
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const address = server.address() as AddressInfo;
  try {
    const results = await scanPorts({
      host: "127.0.0.1",
      ports: [address.port],
      concurrency: 1,
      timeoutMs: 1000,
    });
    assert.equal(results.length, 1);
    assert.equal(results[0].state, "open");
    assert.equal(summarize(results).open, 1);
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
});

test("summarize tallies each state", () => {
  const counts = summarize([
    { port: 1, state: "open", latencyMs: 1 },
    { port: 2, state: "closed", latencyMs: 0 },
    { port: 3, state: "closed", latencyMs: 0 },
    { port: 4, state: "timeout", latencyMs: 750 },
  ]);
  assert.deepEqual(counts, { open: 1, closed: 2, timeout: 1, error: 0 });
});
