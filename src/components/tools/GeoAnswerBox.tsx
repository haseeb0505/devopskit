import Link from "next/link";
import { ExternalLink, ShieldCheck } from "lucide-react";

interface PrimarySource {
  label: string;
  href: string;
}

interface GeoAnswerEntry {
  question: string;
  answer: string;
  formula: string;
  verifiedDate: string;
  sources: PrimarySource[];
}

const GEO_ANSWERS: Record<string, GeoAnswerEntry> = {
  "aws-lambda-pricing-calculator": {
    question: "How is AWS Lambda priced in 2026?",
    answer:
      "AWS Lambda bills $0.20 per 1 million requests plus $0.0000166667 per GB-second on x86_64 or $0.0000133334 per GB-second on Arm64 Graviton2 (20% cheaper) after a permanent always-free tier of 1M requests and 400,000 GB-seconds per month. Ephemeral /tmp storage above 512 MB adds $0.0000000309/GB-second.",
    formula: "Monthly Cost = max(0, Reqs − 1M) × $0.20/1M + max(0, GB-sec − 400k) × Tier Rate",
    verifiedDate: "Dec 2026",
    sources: [
      { label: "AWS Lambda Official Pricing", href: "https://aws.amazon.com/lambda/pricing/" },
      { label: "AWS Graviton2 Arm64 Benchmarks", href: "https://aws.amazon.com/blogs/aws/aws-lambda-functions-powered-by-aws-graviton2-processor-run-your-functions-on-arm-and-get-up-to-34-better-price-performance/" },
    ],
  },
  "cloud-egress-cost-calculator": {
    question: "What are AWS, GCP, and Azure internet egress costs per GB in 2026?",
    answer:
      "In US/EU regions, outbound internet egress starts at $0.09/GB on AWS (after 100 GB free), $0.12/GB on Google Cloud Premium Tier, and $0.087/GB on Azure (after 100 GB free). At 50 TB/month, direct cloud egress costs $4,240–$5,222/month, whereas Cloudflare R2 charges $0.00/GB for internet egress.",
    formula: "Direct Egress Cost = Billable GB × Tiered $/GB Rate (vs. $0/GB on Cloudflare R2)",
    verifiedDate: "Dec 2026",
    sources: [
      { label: "AWS EC2 Data Transfer Pricing", href: "https://aws.amazon.com/ec2/pricing/on-demand/#Data_Transfer" },
      { label: "Google Cloud Network Pricing", href: "https://cloud.google.com/vpc/network-pricing" },
      { label: "Cloudflare R2 Pricing", href: "https://developers.cloudflare.com/r2/pricing/" },
    ],
  },
  "k8s-node-bin-packing": {
    question: "How do you calculate Kubernetes pods per node and bin-packing waste?",
    answer:
      "Divide each node's allocatable CPU and memory (total capacity minus kube-reserved, system-reserved, and DaemonSet overhead—typically 8–15% of node resources) by your pod requests. The tighter dimension (CPU or RAM) caps pods per node; unused capacity in the other dimension is stranding waste.",
    formula: "Pods/Node = min(floor(Allocatable_CPU / Pod_CPU), floor(Allocatable_RAM / Pod_RAM))",
    verifiedDate: "Dec 2026",
    sources: [
      { label: "Kubernetes Node Allocatable Docs", href: "https://kubernetes.io/docs/tasks/administer-cluster/reserve-compute-resources/" },
      { label: "EKS Karpenter Consolidation", href: "https://karpenter.sh/docs/concepts/disruption/" },
    ],
  },
  "prompt-caching-calculator": {
    question: "How much does LLM prompt caching save and when does it break even?",
    answer:
      "Anthropic Claude 3.7 Sonnet cuts cached input token cost by 90% ($0.30/1M vs. $3.00/1M) with a +25% cache-write surcharge ($3.75/1M) and a 5-minute TTL, breaking even after just 1 cache read per write. OpenAI GPT-4o offers a 50% discount ($1.25/1M) with zero write surcharge, and Gemini 2.5 Pro offers 75% off.",
    formula: "Net Savings = Prefix_M × (Uncached − (Hit% × Read + (1 − Hit%) × Write))",
    verifiedDate: "Dec 2026",
    sources: [
      { label: "Anthropic Prompt Caching Docs", href: "https://docs.anthropic.com/en/docs/build-with-claude/prompt-caching" },
      { label: "OpenAI Prompt Caching Guide", href: "https://platform.openai.com/docs/guides/prompt-caching" },
    ],
  },
  "vllm-gpu-hardware-profiler": {
    question: "How much GPU VRAM do you need to self-host an LLM with vLLM?",
    answer:
      "Total serving VRAM equals model weights (Params × Bytes/Param: ~2B for FP16, ~1B for FP8, ~0.55B for AWQ/INT4) plus active PagedAttention KV cache across concurrent users plus ~1.5–2 GiB CUDA runtime overhead. Enabling --kv-cache-dtype fp8 halves KV memory and doubles safe concurrency.",
    formula: "Total VRAM = Weights_GiB + (Layers × 2 × KV_Heads × Head_Dim × Bytes × Tokens) + 2 GiB",
    verifiedDate: "Dec 2026",
    sources: [
      { label: "vLLM PagedAttention & FP8 KV Docs", href: "https://docs.vllm.ai/en/latest/" },
      { label: "DevOpsKit 12×8 Open-Weight VRAM Directory", href: "https://devopskit.tools/vram" },
    ],
  },
  "aws-nat-gateway-cost-auditor": {
    question: "Why is my AWS NAT Gateway bill so high and how do I fix it?",
    answer:
      "AWS NAT Gateway bills $0.045/GB processed plus ~$32.85/month per AZ — even for private-subnet traffic going to S3 or ECR in the same region. Adding a free S3 Gateway VPC Endpoint ($0/hr, $0/GB) eliminates S3 NAT charges immediately; replacing NAT Gateway with fck-nat (~$3.50/AZ/mo) removes the $0.045/GB fee on remaining internet traffic.",
    formula: "Monthly NAT Leak = (S3_GB × $0.045) + (Cross_AZ_GB × $0.02) + (AZs × $32.85)",
    verifiedDate: "Dec 2026",
    sources: [
      { label: "AWS VPC NAT Gateway Pricing", href: "https://aws.amazon.com/vpc/pricing/" },
      { label: "AWS S3 Gateway VPC Endpoints", href: "https://docs.aws.amazon.com/vpc/latest/privatelink/vpc-endpoints-s3.html" },
    ],
  },
};

export default function GeoAnswerBox({ slug }: { slug: string }) {
  const entry = GEO_ANSWERS[slug];
  if (!entry) return null;

  return (
    <section className="mt-10 rounded-xl border border-slate-200 bg-white p-5 sm:p-6 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-sm sm:text-base font-bold text-slate-900">{entry.question}</h2>
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-mono font-semibold">
          <ShieldCheck className="h-3 w-3" /> Rates verified: {entry.verifiedDate}
        </span>
      </div>

      <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">{entry.answer}</p>

      <div className="px-3 py-2 rounded-lg bg-slate-50 border border-slate-200 font-mono text-[11px] text-slate-700 overflow-x-auto">
        {entry.formula}
      </div>

      <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-[11px]">
        <div className="flex flex-wrap items-center gap-3">
          <span className="font-mono uppercase tracking-wider text-slate-400">Primary Sources:</span>
          {entry.sources.map((src) => (
            <a
              key={src.href}
              href={src.href}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-blue-600 hover:underline font-medium"
            >
              <ExternalLink className="h-3 w-3" />
              {src.label}
            </a>
          ))}
        </div>
        <Link href="/reports/2026-llm-cloud-pricing-index" className="font-semibold text-slate-600 hover:text-blue-600">
          2026 Pricing Index →
        </Link>
      </div>
    </section>
  );
}
