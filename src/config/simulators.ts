import type { LucideIcon } from "lucide-react";
import { Cpu, Network, Box, Server, Gauge } from "lucide-react";

export interface SimulatorEntry {
  slug: string;
  title: string;
  short: string;
  category: "AI Infra" | "AWS FinOps" | "Kubernetes" | "Serverless" | "API Reliability";
  description: string;
  billMetric: string;
  icon: LucideIcon;
}

export const SIMULATORS: SimulatorEntry[] = [
  {
    slug: "llm-kv-cache-batching",
    title: "LLM Continuous Batching & KV Cache",
    short: "KV Cache & Batching",
    category: "AI Infra",
    description:
      "Watch vLLM PagedAttention blocks fill VRAM, compare continuous vs. static batching, and trigger KV cache preemptions.",
    billMetric: "Live $/1M output tokens",
    icon: Cpu,
  },
  {
    slug: "aws-nat-gateway-flow",
    title: "AWS NAT Gateway & VPC Egress Flow",
    short: "NAT Gateway Flow",
    category: "AWS FinOps",
    description:
      "Animated VPC packet flow comparing NAT Gateway ($0.045/GB) against S3 Gateway Endpoints ($0/GB), cross-AZ tax, and fck-nat.",
    billMetric: "Live $/mo egress leak",
    icon: Network,
  },
  {
    slug: "k8s-autoscaling",
    title: "K8s Autoscaling: Karpenter vs CA",
    short: "Karpenter vs CA",
    category: "Kubernetes",
    description:
      "Race Karpenter against Cluster Autoscaler under pod spikes and traffic drops — comparing boot latency, Spot right-sizing, and idle waste.",
    billMetric: "Live $/mo EC2 savings",
    icon: Box,
  },
  {
    slug: "serverless-concurrency",
    title: "Serverless Concurrency: Lambda vs Cloud Run",
    short: "Lambda vs Cloud Run",
    category: "Serverless",
    description:
      "Compare 1:1 AWS Lambda microVMs and cold starts against multi-request Google Cloud Run containers under traffic bursts.",
    billMetric: "Live $/mo comparison",
    icon: Server,
  },
  {
    slug: "rate-limiter-retry-storm",
    title: "API Rate Limiter & Retry Storm",
    short: "Rate Limiter & Storm",
    category: "API Reliability",
    description:
      "Token bucket & sliding window under load spikes — compare immediate retry storms against exponential backoff with jitter.",
    billMetric: "Wasted 429 API GW $/mo",
    icon: Gauge,
  },
];

export function simulatorHref(slug: string) {
  return `/simulators/${slug}`;
}
