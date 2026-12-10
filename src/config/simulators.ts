import type { LucideIcon } from "lucide-react";
import { Cpu, Network, Box, Server, Gauge, Sparkles, Globe, Share2 } from "lucide-react";

export interface SimulatorEntry {
  slug: string;
  title: string;
  short: string;
  category:
    | "AI Infra"
    | "AWS FinOps"
    | "Kubernetes"
    | "Serverless"
    | "API Reliability"
    | "Edge & Networking";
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
  {
    slug: "prompt-caching-prefix",
    title: "LLM Prompt Caching & Prefix Invalidation",
    short: "Prompt Caching",
    category: "AI Infra",
    description:
      "Watch KV prefix caches warm up, expire on TTL, and bust when a dynamic timestamp slips to position 0 across Claude, GPT-4o & Gemini.",
    billMetric: "Live $/1M input & TTFT",
    icon: Sparkles,
  },
  {
    slug: "cdn-cloud-egress-flow",
    title: "CDN & Cloud Egress Flow",
    short: "CDN & Egress Flow",
    category: "Edge & Networking",
    description:
      "Trigger global edge cache purges and 4× viral spikes to compare AWS S3/GCP/Azure origin egress bills against Edge CDNs and $0-egress Cloudflare R2.",
    billMetric: "Live $/mo egress bill",
    icon: Globe,
  },
  {
    slug: "multi-az-load-balancing",
    title: "Multi-AZ Load Balancing & Cross-AZ Tax",
    short: "Multi-AZ Load Balancer",
    category: "Edge & Networking",
    description:
      "Compare Round Robin, Least Connections, and AZ-Aware routing across 3 AZs — crash a server, watch health checks fail over, and eliminate the $0.02/GB cross-AZ tax.",
    billMetric: "Live $/mo cross-AZ tax",
    icon: Share2,
  },
];

export function simulatorHref(slug: string) {
  return `/simulators/${slug}`;
}
