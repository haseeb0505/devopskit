export interface ServerlessSimConfig {
  incomingRps: number;
  avgDurationMs: number;
  memoryMB: number;
  cloudRunConcurrency: number;
  lambdaArch: "x86" | "arm";
}

export interface InFlightReq {
  id: number;
  remainingMs: number;
  totalMs: number;
  wasColdStart: boolean;
}

export interface ServerlessSimState {
  config: ServerlessSimConfig;
  timeSec: number;
  nextReqId: number;
  spawnAcc: number;
  /** Temporary burst boost that decays over time */
  burstRps: number;
  inFlight: InFlightReq[];
  lambdaWarmPool: number;
  cloudRunWarmContainers: number;
  lambdaColdStarts: number;
  cloudRunColdStarts: number;
  totalRequests: number;
}

export interface ServerlessSimSummary {
  effectiveRps: number;
  inFlightCount: number;
  lambdaActiveEnvs: number;
  cloudRunActiveContainers: number;
  lambdaMonthlyUSD: number;
  cloudRunMonthlyUSD: number;
  cheaper: "Google Cloud Run" | "AWS Lambda" | "Tie";
  monthlyDiffUSD: number;
  lambdaColdStarts: number;
  cloudRunColdStarts: number;
}

const LAMBDA_REQ_PER_1M = 0.2;
const LAMBDA_GB_SEC_X86 = 0.0000166667;
const LAMBDA_GB_SEC_ARM = 0.0000133334;
const CLOUD_RUN_REQ_PER_1M = 0.4;
const CLOUD_RUN_VCPU_SEC = 0.000024;
const CLOUD_RUN_GIB_SEC = 0.0000025;

export function createServerlessSimState(config: ServerlessSimConfig): ServerlessSimState {
  let s: ServerlessSimState = {
    config,
    timeSec: 0,
    nextReqId: 1,
    spawnAcc: 0,
    burstRps: 0,
    inFlight: [],
    lambdaWarmPool: 2,
    cloudRunWarmContainers: 1,
    lambdaColdStarts: 0,
    cloudRunColdStarts: 0,
    totalRequests: 0,
  };
  for (let i = 0; i < 8; i++) s = stepServerlessSim(s, 0.15);
  return { ...s, lambdaColdStarts: 0, cloudRunColdStarts: 0 };
}

export function triggerServerlessBurst(state: ServerlessSimState, extraRps = 60): ServerlessSimState {
  return { ...state, burstRps: Math.min(180, state.burstRps + extraRps) };
}

export function stepServerlessSim(prev: ServerlessSimState, dtSec: number): ServerlessSimState {
  const timeSec = prev.timeSec + dtSec;
  const dtMs = dtSec * 1000;
  const burstRps = Math.max(0, prev.burstRps - 14 * dtSec);
  const effectiveRps = prev.config.incomingRps + burstRps;

  // Advance existing in-flight requests
  const inFlight = prev.inFlight
    .map((r) => ({ ...r, remainingMs: r.remainingMs - dtMs }))
    .filter((r) => r.remainingMs > 0);

  let spawnAcc = prev.spawnAcc + effectiveRps * dtSec;
  let nextReqId = prev.nextReqId;
  let totalRequests = prev.totalRequests;
  let lambdaWarmPool = prev.lambdaWarmPool;
  let cloudRunWarmContainers = prev.cloudRunWarmContainers;
  let lambdaColdStarts = prev.lambdaColdStarts;
  let cloudRunColdStarts = prev.cloudRunColdStarts;

  const newReqsCount = Math.min(40, Math.floor(spawnAcc));
  spawnAcc -= newReqsCount;

  for (let i = 0; i < newReqsCount; i++) {
    const neededLambdaEnvs = inFlight.length + 1;
    let wasCold = false;
    if (neededLambdaEnvs > lambdaWarmPool) {
      lambdaColdStarts += 1;
      lambdaWarmPool = neededLambdaEnvs;
      wasCold = true;
    }

    const neededCrContainers = Math.ceil(neededLambdaEnvs / Math.max(1, prev.config.cloudRunConcurrency));
    if (neededCrContainers > cloudRunWarmContainers) {
      cloudRunColdStarts += 1;
      cloudRunWarmContainers = neededCrContainers;
    }

    inFlight.push({
      id: nextReqId++,
      remainingMs: prev.config.avgDurationMs + (wasCold ? 280 : 0),
      totalMs: prev.config.avgDurationMs + (wasCold ? 280 : 0),
      wasColdStart: wasCold,
    });
    totalRequests += 1;
  }

  // Gradually scale down idle warm pools when traffic subsides
  if (inFlight.length < lambdaWarmPool && Math.floor(timeSec * 2) % 4 === 0) {
    lambdaWarmPool = Math.max(inFlight.length, lambdaWarmPool - 1);
  }
  const activeCr = Math.max(1, Math.ceil(inFlight.length / Math.max(1, prev.config.cloudRunConcurrency)));
  if (activeCr < cloudRunWarmContainers && Math.floor(timeSec * 2) % 6 === 0) {
    cloudRunWarmContainers = Math.max(activeCr, cloudRunWarmContainers - 1);
  }

  return {
    config: prev.config,
    timeSec,
    nextReqId,
    spawnAcc,
    burstRps,
    inFlight,
    lambdaWarmPool,
    cloudRunWarmContainers,
    lambdaColdStarts,
    cloudRunColdStarts,
    totalRequests,
  };
}

export function getServerlessSummary(state: ServerlessSimState): ServerlessSimSummary {
  const effectiveRps = Math.round(state.config.incomingRps + state.burstRps);
  const monthlyReqs = effectiveRps * 86_400 * 30;
  const durSec = state.config.avgDurationMs / 1000;
  const memGB = state.config.memoryMB / 1024;

  // AWS Lambda monthly (with always-free tier: 1M reqs, 400k GB-s)
  const billableLambdaReqs = Math.max(0, monthlyReqs - 1_000_000);
  const billableLambdaGbSec = Math.max(0, monthlyReqs * durSec * memGB - 400_000);
  const gbRate = state.config.lambdaArch === "arm" ? LAMBDA_GB_SEC_ARM : LAMBDA_GB_SEC_X86;
  const lambdaMonthlyUSD =
    (billableLambdaReqs / 1_000_000) * LAMBDA_REQ_PER_1M + billableLambdaGbSec * gbRate;

  // Google Cloud Run monthly (with free tier: 2M reqs, 180k vCPU-s, 360k GiB-s)
  const conc = Math.max(1, state.config.cloudRunConcurrency);
  const instanceSec = (monthlyReqs * durSec) / conc;
  const billableCrReqs = Math.max(0, monthlyReqs - 2_000_000);
  const billableVcpu = Math.max(0, instanceSec * 1 - 180_000);
  const billableGib = Math.max(0, instanceSec * memGB - 360_000);
  const cloudRunMonthlyUSD =
    (billableCrReqs / 1_000_000) * CLOUD_RUN_REQ_PER_1M +
    billableVcpu * CLOUD_RUN_VCPU_SEC +
    billableGib * CLOUD_RUN_GIB_SEC;

  const diff = Math.abs(lambdaMonthlyUSD - cloudRunMonthlyUSD);
  const cheaper: ServerlessSimSummary["cheaper"] =
    cloudRunMonthlyUSD < lambdaMonthlyUSD - 0.5
      ? "Google Cloud Run"
      : lambdaMonthlyUSD < cloudRunMonthlyUSD - 0.5
        ? "AWS Lambda"
        : "Tie";

  return {
    effectiveRps,
    inFlightCount: state.inFlight.length,
    lambdaActiveEnvs: state.inFlight.length,
    cloudRunActiveContainers:
      state.inFlight.length === 0 ? 0 : Math.ceil(state.inFlight.length / conc),
    lambdaMonthlyUSD: parseFloat(lambdaMonthlyUSD.toFixed(2)),
    cloudRunMonthlyUSD: parseFloat(cloudRunMonthlyUSD.toFixed(2)),
    cheaper,
    monthlyDiffUSD: parseFloat(diff.toFixed(2)),
    lambdaColdStarts: state.lambdaColdStarts,
    cloudRunColdStarts: state.cloudRunColdStarts,
  };
}
