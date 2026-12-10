import test from "node:test";
import assert from "node:assert/strict";
import {
  createRateLimitSimState,
  stepRateLimitSim,
  triggerRateLimitSpike,
  getRateLimitMetrics,
  type RateLimitSimConfig,
  // @ts-expect-error TypeScript path alias extension compatibility
} from "./rateLimiterRetryStorm.ts";

const overloadedConfig: RateLimitSimConfig = {
  algorithm: "token-bucket",
  retryPolicy: "immediate-storm",
  incomingRps: 45,
  limitRps: 30,
  burstCapacity: 20,
  apiGatewayCostPer1M: 3.5,
};

test("immediate retry storm causes significantly more rejected requests and wasted spend than exponential backoff", () => {
  let storm = createRateLimitSimState({ ...overloadedConfig, retryPolicy: "immediate-storm" }, 9);
  let backoff = createRateLimitSimState({ ...overloadedConfig, retryPolicy: "exponential-jitter" }, 9);

  storm = triggerRateLimitSpike(storm, 30);
  backoff = triggerRateLimitSpike(backoff, 30);

  for (let i = 0; i < 40; i++) {
    storm = stepRateLimitSim(storm, 0.15);
    backoff = stepRateLimitSim(backoff, 0.15);
  }

  assert.ok(
    storm.rejectedCount > backoff.rejectedCount,
    `Expected storm rejections (${storm.rejectedCount}) > backoff (${backoff.rejectedCount})`
  );
  const stormMetrics = getRateLimitMetrics(storm);
  assert.ok(stormMetrics.wastedMonthlyUSD > 0);
});

test("healthy traffic under limitRps has 100% accept rate and $0 wasted spend", () => {
  let healthy = createRateLimitSimState(
    { ...overloadedConfig, incomingRps: 15, limitRps: 40, burstCapacity: 40 },
    5
  );
  for (let i = 0; i < 20; i++) {
    healthy = stepRateLimitSim(healthy, 0.15);
  }
  const m = getRateLimitMetrics(healthy);
  assert.equal(m.acceptRatePct, 100);
  assert.equal(m.wastedMonthlyUSD, 0);
});
