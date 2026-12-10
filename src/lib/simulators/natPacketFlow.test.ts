import test from "node:test";
import assert from "node:assert/strict";
import {
  calculateNatFlowCosts,
  createNatSimState,
  stepNatSim,
  type NatSimConfig,
  // @ts-expect-error TypeScript path alias extension compatibility
} from "./natPacketFlow.ts";

const leakingConfig: NatSimConfig = {
  azCount: 2,
  natMode: "managed-per-az",
  hasS3GatewayEndpoint: false,
  hasEcrInterfaceEndpoint: false,
  monthlyS3GB: 20_000,
  monthlyEcrGB: 2_000,
  monthlyInternetGB: 1_000,
  monthlyCrossAzGB: 5_000,
};

test("enabling S3 Gateway Endpoint eliminates $0.045/GB NAT processing on 20 TB S3 traffic", () => {
  const before = calculateNatFlowCosts(leakingConfig);
  const after = calculateNatFlowCosts({ ...leakingConfig, hasS3GatewayEndpoint: true });
  const saved = before.totalMonthly - after.totalMonthly;
  assert.ok(Math.abs(saved - 20_000 * 0.045) < 0.05, `Expected $900 saved, got ${saved}`);
});

test("single-shared-nat across 2 AZs incurs cross-AZ hairpinning tax", () => {
  const perAz = calculateNatFlowCosts(leakingConfig);
  const shared = calculateNatFlowCosts({ ...leakingConfig, natMode: "single-shared-nat" });
  assert.ok(shared.crossAzMonthly > perAz.crossAzMonthly);
});

test("stepNatSim spawns packets along s3-endpoint when enabled and nat-gateway when disabled", () => {
  let leak = createNatSimState(leakingConfig, 7);
  let fixed = createNatSimState({ ...leakingConfig, hasS3GatewayEndpoint: true }, 7);

  for (let i = 0; i < 20; i++) {
    leak = stepNatSim(leak, 0.2);
    fixed = stepNatSim(fixed, 0.2);
  }

  assert.ok(leak.packets.some((p) => p.kind === "s3" && p.route === "nat-gateway" && p.isLeakingMoney));
  assert.ok(fixed.packets.some((p) => p.kind === "s3" && p.route === "s3-endpoint" && !p.isLeakingMoney));
  assert.ok(fixed.wastedDollars < leak.wastedDollars);
});
