import test from "node:test";
import assert from "node:assert/strict";
import {
  createServerlessSimState,
  stepServerlessSim,
  triggerServerlessBurst,
  getServerlessSummary,
  type ServerlessSimConfig,
  // @ts-expect-error TypeScript path alias extension compatibility
} from "./serverlessConcurrency.ts";

const webApiConfig: ServerlessSimConfig = {
  incomingRps: 40,
  avgDurationMs: 250,
  memoryMB: 512,
  cloudRunConcurrency: 20,
  lambdaArch: "x86",
};

test("Cloud Run uses far fewer containers and costs less than Lambda on high-concurrency I/O web APIs", () => {
  const sim = createServerlessSimState(webApiConfig);
  const summary = getServerlessSummary(sim);
  assert.ok(summary.cloudRunActiveContainers < summary.lambdaActiveEnvs);
  assert.equal(summary.cheaper, "Google Cloud Run");
  assert.ok(summary.cloudRunMonthlyUSD < summary.lambdaMonthlyUSD);
});

test("traffic burst causes significantly more Lambda cold starts than Cloud Run container cold starts", () => {
  let sim = createServerlessSimState({ ...webApiConfig, incomingRps: 10 });
  sim = triggerServerlessBurst(sim, 80);
  for (let i = 0; i < 12; i++) {
    sim = stepServerlessSim(sim, 0.15);
  }
  const summary = getServerlessSummary(sim);
  assert.ok(summary.lambdaColdStarts > summary.cloudRunColdStarts);
});
