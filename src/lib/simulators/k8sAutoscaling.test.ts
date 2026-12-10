import test from "node:test";
import assert from "node:assert/strict";
import {
  createK8sSimState,
  stepK8sSim,
  getClusterSummary,
  type K8sSimConfig,
  // @ts-expect-error TypeScript path alias extension compatibility
} from "./k8sAutoscaling.ts";

const baseConfig: K8sSimConfig = {
  podCpu: 1.0,
  podMemGiB: 2.0,
  daemonSetCpu: 0.5,
  daemonSetMemGiB: 1.5,
  targetReplicas: 18,
  useSpotForKarpenter: true,
  mixedWorkload: false,
};

test("Karpenter costs significantly less per month than Cluster Autoscaler for the same workload", () => {
  const sim = createK8sSimState(baseConfig);
  const ca = getClusterSummary(sim.clusterAutoscaler);
  const karp = getClusterSummary(sim.karpenter);

  assert.equal(ca.pendingPods, 0);
  assert.equal(karp.pendingPods, 0);
  assert.ok(karp.monthlyCost < ca.monthlyCost, `Expected Karpenter ($${karp.monthlyCost}) < CA ($${ca.monthlyCost})`);
});

test("Karpenter clears pending pods faster after a sudden replica spike", () => {
  let sim = createK8sSimState(baseConfig);
  sim = { ...sim, config: { ...sim.config, targetReplicas: 48 } };

  // After 1.5s, Karpenter (~0.9s boot) should have cleared pending pods while CA (~3.2s boot) still has pending pods
  for (let i = 0; i < 6; i++) {
    sim = stepK8sSim(sim, 0.25);
  }
  const ca = getClusterSummary(sim.clusterAutoscaler);
  const karp = getClusterSummary(sim.karpenter);
  assert.ok(karp.pendingPods < ca.pendingPods, `Expected Karpenter pending (${karp.pendingPods}) < CA (${ca.pendingPods})`);
});

test("Karpenter consolidates idle nodes faster after traffic drops", () => {
  let sim = createK8sSimState({ ...baseConfig, targetReplicas: 40 });
  const initialCaNodes = sim.clusterAutoscaler.nodes.length;
  sim = { ...sim, config: { ...sim.config, targetReplicas: 6 } };

  // Advance 3s: Karpenter consolidates (~1.8s), CA still holds idle nodes (~9s cooldown)
  for (let i = 0; i < 12; i++) {
    sim = stepK8sSim(sim, 0.25);
  }
  assert.ok(sim.karpenter.nodes.length < sim.clusterAutoscaler.nodes.length);
  assert.equal(sim.clusterAutoscaler.nodes.length, initialCaNodes);
});
