import test from "node:test";
import assert from "node:assert/strict";
import {
  createCdnEgressState,
  stepCdnEgressSim,
  purgeEdgeCache,
  DEFAULT_CDN_EGRESS_CONFIG,
  // @ts-expect-error Node --experimental-strip-types ESM import compatibility
} from "./cdnEgressFlow.ts";

test("Cloudflare R2 zero-egress eliminates >95% of direct AWS S3 egress bill", () => {
  const direct = createCdnEgressState({
    ...DEFAULT_CDN_EGRESS_CONFIG,
    origin: "aws-s3",
    mode: "direct-origin",
    monthlyBandwidthTb: 50,
  });
  const r2 = createCdnEgressState({
    ...DEFAULT_CDN_EGRESS_CONFIG,
    origin: "cloudflare-r2",
    mode: "r2-zero-egress",
    monthlyBandwidthTb: 50,
  });
  assert.ok(direct.monthlyBill > 4000, `Expected >$4000 direct S3 bill, got $${direct.monthlyBill}`);
  assert.ok(r2.monthlyBill < 100, `Expected <$100 R2 bill, got $${r2.monthlyBill}`);
  assert.ok(r2.monthlySavings > 4000, `Expected >$4000/mo savings, got $${r2.monthlySavings}`);
});

test("purging edge cache drops hit rate and causes origin egress stampede that gradually recovers", () => {
  let sim = createCdnEgressState({
    ...DEFAULT_CDN_EGRESS_CONFIG,
    mode: "cdn-edge",
    targetHitRatePct: 90,
  });
  const steadyOriginTb = sim.originEgressTb;

  sim = purgeEdgeCache(sim);
  sim = stepCdnEgressSim(sim, 1);
  assert.ok(sim.originEgressTb > steadyOriginTb * 2, "Expected origin egress to spike after purge");

  for (let i = 0; i < 15; i++) {
    sim = stepCdnEgressSim(sim, 1);
  }
  assert.ok(sim.currentHitRatePct >= 85, `Expected cache to warm back up, got ${sim.currentHitRatePct}%`);
});
