import test from "node:test";
import assert from "node:assert/strict";
import {
  createMultiAzLbState,
  stepMultiAzLbSim,
  crashServer,
  DEFAULT_MULTI_AZ_CONFIG,
  // @ts-expect-error Node --experimental-strip-types ESM import compatibility
} from "./multiAzLoadBalancing.ts";

test("AZ-aware routing eliminates cross-AZ data transfer tax compared to Round Robin", () => {
  const rr = createMultiAzLbState({
    ...DEFAULT_MULTI_AZ_CONFIG,
    algorithm: "round-robin",
    incomingRps: 600,
    avgPayloadKb: 128,
  });
  const azAware = createMultiAzLbState({
    ...DEFAULT_MULTI_AZ_CONFIG,
    algorithm: "az-aware",
    incomingRps: 600,
    avgPayloadKb: 128,
  });
  assert.ok(rr.crossAzPct >= 65, `Expected ~67% cross-AZ in round-robin, got ${rr.crossAzPct}%`);
  assert.ok(rr.monthlyCrossAzCost > 1000, `Expected >$1000/mo cross-AZ tax, got $${rr.monthlyCrossAzCost}`);
  assert.equal(azAware.crossAzPct, 0);
  assert.equal(azAware.monthlyCrossAzCost, 0);
});

test("crashing a server causes failures until health checks eject it after 4 ticks", () => {
  let sim = createMultiAzLbState({
    ...DEFAULT_MULTI_AZ_CONFIG,
    incomingRps: 300,
    algorithm: "least-connections",
  });
  sim = crashServer(sim);
  sim = stepMultiAzLbSim(sim, 1);
  assert.ok(sim.failedRps > 0, "Expected failed requests while dead server is still in pool");

  for (let i = 0; i < 4; i++) {
    sim = stepMultiAzLbSim(sim, 1);
  }
  const ejected = sim.servers.filter((s) => s.status === "ejected");
  assert.equal(ejected.length, 1, "Expected crashed server to be ejected by health checks");
  assert.equal(sim.failedRps, 0, "Expected zero failed requests after health check ejection");
});
