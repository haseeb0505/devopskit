export type NatArchitecture = "managed-per-az" | "single-shared-nat" | "fck-nat";
export type TrafficKind = "s3" | "ecr" | "internet" | "cross-az";

export interface NatSimConfig {
  azCount: 1 | 2 | 3;
  natMode: NatArchitecture;
  hasS3GatewayEndpoint: boolean;
  hasEcrInterfaceEndpoint: boolean;
  monthlyS3GB: number;
  monthlyEcrGB: number;
  monthlyInternetGB: number;
  monthlyCrossAzGB: number;
}

export interface NatPacket {
  id: number;
  kind: TrafficKind;
  /** Route taken by this packet */
  route: "s3-endpoint" | "ecr-endpoint" | "nat-gateway" | "fck-nat" | "cross-az";
  /** True when the packet is paying avoidable NAT/cross-AZ fees */
  isLeakingMoney: boolean;
  /** 0 -> 1 along SVG path */
  progress: number;
  speed: number;
  /** Which source AZ subnet (0 = AZ-a, 1 = AZ-b) */
  sourceAz: 0 | 1;
}

export interface NatCostBreakdown {
  natHourlyMonthly: number;
  natProcessingMonthly: number;
  internetEgressMonthly: number;
  crossAzMonthly: number;
  vpcEndpointsMonthly: number;
  totalMonthly: number;
  optimizedMonthly: number;
  monthlyWaste: number;
  annualWaste: number;
}

export interface NatSimEvent {
  id: number;
  timeSec: number;
  kind: "info" | "warn" | "error" | "success";
  text: string;
}

export interface NatSimState {
  config: NatSimConfig;
  timeSec: number;
  seed: number;
  nextPacketId: number;
  spawnAccumulator: number;
  packets: NatPacket[];
  /** Simulated monthly dollars burned in the running counter */
  burnedDollars: number;
  wastedDollars: number;
  totalCostHistory: number[];
  wasteHistory: number[];
  leakPacketsHistory: number[];
  events: NatSimEvent[];
  nextEventId: number;
}

const NAT_HOURLY = 0.045; // $/hr per AWS NAT Gateway (~$32.85/mo)
const NAT_PER_GB = 0.045; // $/GB processed
const FCK_NAT_MONTHLY_PER_AZ = 3.5; // t4g.nano / micro
const INTERNET_EGRESS_PER_GB = 0.09;
const CROSS_AZ_ROUNDTRIP_PER_GB = 0.02;
const ECR_ENDPOINT_MONTHLY_PER_AZ = 14.6; // api + dkr endpoints (~$0.01/hr * 2 * 730)
const ECR_ENDPOINT_PER_GB = 0.01;

function nextRand(seed: number): [number, number] {
  const next = (seed * 1664525 + 1013904223) >>> 0;
  return [next / 0x100000000, next];
}

export function calculateNatFlowCosts(config: NatSimConfig): NatCostBreakdown {
  const activeNatCount = config.natMode === "single-shared-nat" ? 1 : config.azCount;

  const natHourlyMonthly =
    config.natMode === "fck-nat"
      ? FCK_NAT_MONTHLY_PER_AZ * config.azCount
      : NAT_HOURLY * 730 * activeNatCount;

  const s3ThroughNatGB = config.hasS3GatewayEndpoint ? 0 : config.monthlyS3GB;
  const ecrThroughNatGB = config.hasEcrInterfaceEndpoint ? 0 : config.monthlyEcrGB;
  const totalNatProcessedGB = s3ThroughNatGB + ecrThroughNatGB + config.monthlyInternetGB;

  const natProcessingMonthly =
    config.natMode === "fck-nat" ? 0 : totalNatProcessedGB * NAT_PER_GB;

  // Hairpinning cross-AZ fee when multiple AZs share 1 NAT Gateway
  const hairpinFraction = config.natMode === "single-shared-nat" && config.azCount > 1
    ? (config.azCount - 1) / config.azCount
    : 0;
  const hairpinCrossAzGB = totalNatProcessedGB * hairpinFraction;
  const crossAzMonthly = (config.monthlyCrossAzGB + hairpinCrossAzGB) * CROSS_AZ_ROUNDTRIP_PER_GB;

  // Public internet egress applies to external APIs (S3 in-region & ECR in-region don't pay internet egress)
  const internetEgressMonthly = config.monthlyInternetGB * INTERNET_EGRESS_PER_GB;

  // S3 Gateway Endpoint is $0; ECR Interface Endpoint has hourly + $0.01/GB
  const vpcEndpointsMonthly = config.hasEcrInterfaceEndpoint
    ? ECR_ENDPOINT_MONTHLY_PER_AZ * config.azCount + config.monthlyEcrGB * ECR_ENDPOINT_PER_GB
    : 0;

  const totalMonthly =
    natHourlyMonthly +
    natProcessingMonthly +
    internetEgressMonthly +
    crossAzMonthly +
    vpcEndpointsMonthly;

  // Best-practice baseline: S3 Gateway Endpoint ON + fck-nat (or optimal ECR endpoint if high volume)
  const optEcrCost = Math.min(
    config.monthlyEcrGB * NAT_PER_GB,
    ECR_ENDPOINT_MONTHLY_PER_AZ * config.azCount + config.monthlyEcrGB * ECR_ENDPOINT_PER_GB
  );
  const optimizedMonthly =
    FCK_NAT_MONTHLY_PER_AZ * config.azCount +
    internetEgressMonthly +
    config.monthlyCrossAzGB * CROSS_AZ_ROUNDTRIP_PER_GB +
    (config.natMode === "fck-nat" ? 0 : Math.min(0, optEcrCost));

  const monthlyWaste = Math.max(0, totalMonthly - optimizedMonthly);

  return {
    natHourlyMonthly: parseFloat(natHourlyMonthly.toFixed(2)),
    natProcessingMonthly: parseFloat(natProcessingMonthly.toFixed(2)),
    internetEgressMonthly: parseFloat(internetEgressMonthly.toFixed(2)),
    crossAzMonthly: parseFloat(crossAzMonthly.toFixed(2)),
    vpcEndpointsMonthly: parseFloat(vpcEndpointsMonthly.toFixed(2)),
    totalMonthly: parseFloat(totalMonthly.toFixed(2)),
    optimizedMonthly: parseFloat(optimizedMonthly.toFixed(2)),
    monthlyWaste: parseFloat(monthlyWaste.toFixed(2)),
    annualWaste: Math.round(monthlyWaste * 12),
  };
}

export function createNatSimState(config: NatSimConfig, seed = 101): NatSimState {
  return {
    config,
    timeSec: 0,
    seed,
    nextPacketId: 1,
    spawnAccumulator: 0,
    packets: [],
    burnedDollars: 0,
    wastedDollars: 0,
    totalCostHistory: [],
    wasteHistory: [],
    leakPacketsHistory: [],
    events: [
      {
        id: 1,
        timeSec: 0,
        kind: config.hasS3GatewayEndpoint ? "success" : "warn",
        text: config.hasS3GatewayEndpoint
          ? `VPC initialized (${config.azCount} AZ, S3 Gateway EP active — $0/GB on S3)`
          : `VPC initialized (${config.azCount} AZ, NO S3 Gateway EP — S3 leaking through NAT at $0.045/GB)`,
      },
    ],
    nextEventId: 2,
  };
}

export function stepNatSim(prev: NatSimState, dtSec: number): NatSimState {
  const timeSec = prev.timeSec + dtSec;
  const costs = calculateNatFlowCosts(prev.config);

  // Advance existing packets and drop finished ones
  const packets: NatPacket[] = prev.packets
    .map((p) => ({ ...p, progress: p.progress + p.speed * dtSec }))
    .filter((p) => p.progress < 1);

  const totalGB =
    prev.config.monthlyS3GB +
    prev.config.monthlyEcrGB +
    prev.config.monthlyInternetGB +
    prev.config.monthlyCrossAzGB;

  let seed = prev.seed;
  let nextPacketId = prev.nextPacketId;
  // Spawn 4–9 packets/sec proportional to traffic
  const spawnRate = totalGB > 0 ? Math.min(9, Math.max(3, totalGB / 1800)) : 0;
  let spawnAccumulator = prev.spawnAccumulator + spawnRate * dtSec;

  while (spawnAccumulator >= 1 && packets.length < 28 && totalGB > 0) {
    spawnAccumulator -= 1;
    const [rKind, s1] = nextRand(seed);
    const [rAz, s2] = nextRand(s1);
    seed = s2;

    const pS3 = prev.config.monthlyS3GB / totalGB;
    const pEcr = prev.config.monthlyEcrGB / totalGB;
    const pNet = prev.config.monthlyInternetGB / totalGB;

    let kind: TrafficKind = "cross-az";
    if (rKind < pS3) kind = "s3";
    else if (rKind < pS3 + pEcr) kind = "ecr";
    else if (rKind < pS3 + pEcr + pNet) kind = "internet";

    let route: NatPacket["route"] = "nat-gateway";
    let isLeakingMoney = false;

    if (kind === "s3") {
      if (prev.config.hasS3GatewayEndpoint) {
        route = "s3-endpoint";
        isLeakingMoney = false;
      } else {
        route = prev.config.natMode === "fck-nat" ? "fck-nat" : "nat-gateway";
        isLeakingMoney = prev.config.natMode !== "fck-nat";
      }
    } else if (kind === "ecr") {
      if (prev.config.hasEcrInterfaceEndpoint) {
        route = "ecr-endpoint";
        isLeakingMoney = false;
      } else {
        route = prev.config.natMode === "fck-nat" ? "fck-nat" : "nat-gateway";
        isLeakingMoney = prev.config.natMode !== "fck-nat";
      }
    } else if (kind === "internet") {
      route = prev.config.natMode === "fck-nat" ? "fck-nat" : "nat-gateway";
      isLeakingMoney = prev.config.natMode !== "fck-nat";
    } else {
      route = "cross-az";
      isLeakingMoney = prev.config.azCount > 1;
    }

    const sourceAz: 0 | 1 = prev.config.azCount > 1 && rAz > 0.5 ? 1 : 0;
    packets.push({
      id: nextPacketId++,
      kind,
      route,
      isLeakingMoney,
      progress: 0,
      speed: 0.42 + (nextPacketId % 5) * 0.04,
      sourceAz,
    });
  }

  // Visual burn counter: 1 sim-second = 1 simulated day of spend so users see dollars tick live
  const burnedDollars = prev.burnedDollars + (costs.totalMonthly / 30) * dtSec;
  const wastedDollars = prev.wastedDollars + (costs.monthlyWaste / 30) * dtSec;
  const leakingCount = packets.filter((p) => p.isLeakingMoney).length;

  return {
    config: prev.config,
    timeSec,
    seed,
    nextPacketId,
    spawnAccumulator,
    packets,
    burnedDollars,
    wastedDollars,
    totalCostHistory: [...prev.totalCostHistory, Math.round(costs.totalMonthly)].slice(-60),
    wasteHistory: [...prev.wasteHistory, Math.round(costs.monthlyWaste)].slice(-60),
    leakPacketsHistory: [...prev.leakPacketsHistory, leakingCount].slice(-60),
    events: prev.events,
    nextEventId: prev.nextEventId,
  };
}
