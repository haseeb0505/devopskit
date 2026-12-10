export interface BlogTable {
  headers: string[];
  rows: string[][];
}

export interface BlogSection {
  id: string;
  heading: string;
  paragraphs: string[];
  bullets?: string[];
  table?: BlogTable;
  code?: {
    label: string;
    language: string;
    snippet: string;
  };
  callout?: {
    title: string;
    body: string;
  };
}

export interface BlogPost {
  slug: string;
  title: string;
  shortTitle: string;
  description: string;
  category: "AI Infrastructure" | "AWS FinOps" | "Serverless & Cloud";
  publishedAt: string;
  updatedAt: string;
  readTimeMin: number;
  heroImage: string;
  heroAlt: string;
  tags: string[];
  simulatorSlug: "llm-kv-cache-batching" | "aws-nat-gateway-flow" | "serverless-concurrency";
  simulatorTitle: string;
  simulatorCaption: string;
  pairedToolSlug: string;
  pairedToolTitle: string;
  pairedToolSubtitle: string;
  secondaryLink?: { href: string; label: string };
  takeaways: string[];
  sections: BlogSection[];
  faqs: { question: string; answer: string }[];
}

export const BLOG_POSTS: BlogPost[] = [
  {
    slug: "how-vllm-continuous-batching-cuts-llm-cost",
    title: "How vLLM Continuous Batching Cuts Self-Hosted LLM Cost by 10× (Interactive KV Cache Guide)",
    shortTitle: "vLLM Continuous Batching & KV Cache Economics",
    description:
      "Why self-hosting Llama 3.3 70B or Qwen3 costs $13+/1M tokens at batch=1 and drops under $1.30/1M at batch=16 — plus how PagedAttention KV cache exhaustion causes preemption cliffs.",
    category: "AI Infrastructure",
    publishedAt: "2026-12-10",
    updatedAt: "2026-12-10",
    readTimeMin: 7,
    heroImage: "/images/blog/vllm-continuous-batching.jpg",
    heroAlt: "3D isometric GPU cluster showing vLLM PagedAttention KV cache blocks and continuous batching streams",
    tags: ["vLLM", "PagedAttention", "KV Cache", "GPU FinOps", "Open-Weight LLMs"],
    simulatorSlug: "llm-kv-cache-batching",
    simulatorTitle: "Live Simulator: vLLM PagedAttention & Continuous Batching",
    simulatorCaption:
      "Toggle Continuous vs. Static batching, click +12 Spike, or load the KV Eviction Storm preset to watch real-time $/1M output tokens and VRAM blocks react.",
    pairedToolSlug: "vllm-gpu-hardware-profiler",
    pairedToolTitle: "vLLM & Self-Hosted GPU Hardware Profiler",
    pairedToolSubtitle:
      "Calculate exact VRAM weights, GQA KV cache per token, Tensor Parallelism, and API breakeven for 12 models × 8 GPUs.",
    secondaryLink: { href: "/vram", label: "Browse 12×8 Open-Weight VRAM Directory →" },
    takeaways: [
      "Decode on modern GPUs (H100, H200, RTX 5090) is memory-bandwidth bound: reading 70B weights once for 1 user costs nearly the same time as reading them once for 16 concurrent users.",
      "Moving from batch=1 to continuous batch=16 drops self-hosted cost per 1M output tokens by 8–12× on the exact same GPU hourly bill.",
      "Static batching traps fast requests behind the longest straggler, parking KV cache blocks idle and wasting 25–45% of GPU memory.",
      "When active KV blocks hit 100% of free VRAM, vLLM must preempt and recompute requests — causing a sudden tail-latency cliff. Using `--kv-cache-dtype fp8` doubles your safe concurrency ceiling.",
    ],
    sections: [
      {
        id: "why-batch-1-is-expensive",
        heading: "1. Why Self-Hosting at Batch = 1 Loses to API Pricing",
        paragraphs: [
          "The most common mistake engineering teams make when benchmarking a self-hosted LLM on an H100 or A100 is running a single prompt, measuring 45 tokens/second, and dividing the GPU's hourly rental price by that single stream. At $2.89/hr for a cloud H100, 45 tok/s produces only 162,000 tokens per hour — an eye-watering $17.80 per 1M output tokens, far worse than frontier APIs.",
          "Autoregressive LLM decoding is bottlenecked by HBM memory bandwidth, not Tensor Core FLOPs. Every single output token requires streaming the entire model weight matrix from HBM into SRAM. At batch = 1, over 95% of your H100's compute units sit idle waiting on memory.",
        ],
        table: {
          headers: ["Concurrency (Batch)", "Per-User Speed", "Aggregate Throughput", "Cost / 1M Output (1× H100 @ $2.89/hr)"],
          rows: [
            ["1 user", "~48 tok/s", "48 tok/s", "$16.72 / 1M"],
            ["8 users", "~42 tok/s", "336 tok/s", "$2.39 / 1M"],
            ["16 users", "~36 tok/s", "576 tok/s", "$1.39 / 1M"],
            ["32 users (FP8 KV)", "~28 tok/s", "896 tok/s", "$0.90 / 1M"],
          ],
        },
      },
      {
        id: "continuous-vs-static",
        heading: "2. Continuous Batching vs. Static Batching (The Straggler Tax)",
        paragraphs: [
          "In naive static batching, the server groups N requests together and cannot admit a new request until every request in the batch emits an EOS token. If 7 users ask for a 60-token JSON classification and 1 user asks for a 1,500-token essay, 7 GPU slots sit completely idle for 95% of the batch duration while their KV cache blocks remain pinned in VRAM.",
          "vLLM's iteration-level continuous batching schedules at every single decode step. The instant a short request finishes, its PagedAttention KV blocks are freed back to the global pool and a waiting request starts prefilling on the very next iteration.",
        ],
        callout: {
          title: "Production Rule of Thumb",
          body: "Never size a vLLM cluster for weights alone. Reserve at least 30–40% of total GPU VRAM for the PagedAttention KV cache pool, or your throughput will hit a preemption wall long before compute saturates.",
        },
      },
      {
        id: "kv-cache-math-and-fp8",
        heading: "3. Calculating Your KV Cache Ceiling & Enabling FP8 KV",
        paragraphs: [
          "Each active token in context consumes memory across every Transformer layer and every key/value head (GQA dramatically shrinks this compared to older MHA models). Once model weights (~38 GiB for a 70B AWQ/INT4 model) and CUDA runtime overhead (~2 GiB) are loaded onto an 80 GiB H100, roughly 40 GiB remains for KV blocks.",
          "Enabling FP8 KV cache quantization in vLLM cuts per-token KV memory in half with virtually zero quality degradation on Llama 3.3, Qwen3, and Mistral Small 3 — immediately doubling maximum concurrent users before preemption.",
        ],
        code: {
          label: "Recommended vLLM Production Launch Flags (FP8 KV + Prefix Caching)",
          language: "bash",
          snippet: `vllm serve Qwen/Qwen3-32B \\
  --quantization fp8 \\
  --kv-cache-dtype fp8 \\
  --enable-prefix-caching \\
  --gpu-memory-utilization 0.92 \\
  --max-model-len 32768`,
        },
      },
    ],
    faqs: [
      {
        question: "What causes KV cache preemptions in vLLM?",
        answer:
          "Preemptions occur when active sequences grow long enough that total required KV blocks exceed free GPU VRAM. vLLM pauses and evicts the newest request's KV blocks (recomputing them later when memory frees up), which causes a sudden spike in p99 latency.",
      },
      {
        question: "Does enabling --kv-cache-dtype fp8 hurt accuracy?",
        answer:
          "On Hopper (H100/H200), Ada (L40S/RTX 4090), and Blackwell (B200/RTX 5090) GPUs, FP8 E4M3 KV cache quantization preserves >99.5% of BF16 benchmark accuracy while cutting KV VRAM usage by 50%.",
      },
    ],
  },
  {
    slug: "aws-nat-gateway-s3-egress-trap-terraform-fix",
    title: "The $1,200/mo AWS NAT Gateway S3 Trap (Interactive VPC Demo + Terraform Fix)",
    shortTitle: "The $1,200/mo AWS NAT Gateway S3 Trap",
    description:
      "Why private-subnet EC2 and EKS pods talking to S3 or DynamoDB silently rack up $0.045/GB NAT Gateway processing fees — and the 6-line Terraform Gateway Endpoint that drops it to $0.",
    category: "AWS FinOps",
    publishedAt: "2026-12-10",
    updatedAt: "2026-12-10",
    readTimeMin: 6,
    heroImage: "/images/blog/aws-nat-gateway-s3-trap.jpg",
    heroAlt: "3D isometric VPC network routing private subnet traffic directly to S3 via a free Gateway Endpoint bypassing the NAT Gateway",
    tags: ["AWS NAT Gateway", "VPC Endpoints", "S3 Egress", "Terraform", "fck-nat"],
    simulatorSlug: "aws-nat-gateway-flow",
    simulatorTitle: "Live Simulator: AWS NAT Gateway & VPC Egress Flow",
    simulatorCaption:
      "Toggle the S3 Gateway Endpoint ON/OFF and switch between 1 Shared NAT (Cross-AZ hairpinning), NAT per AZ, and fck-nat to watch your live $/mo bill drop.",
    pairedToolSlug: "aws-nat-gateway-cost-auditor",
    pairedToolTitle: "AWS NAT Gateway & Egress Cost Auditor",
    pairedToolSubtitle:
      "Audit your exact TB/mo S3 traffic, cross-AZ hairpinning, and fck-nat replacement ROI with 1-click Terraform export.",
    takeaways: [
      "AWS NAT Gateway charges $0.045/GB for every gigabyte processed plus ~$32.85/mo per AZ — even when traffic stays inside the same AWS region going to S3 or DynamoDB.",
      "25 TB/mo of private-subnet S3 backups, Docker pulls (ECR layers stored in S3), or Spark/ClickHouse queries costs $1,152/mo in pure NAT processing fees.",
      "Adding a free AWS S3 Gateway VPC Endpoint routes 100% of S3 traffic directly over the AWS backbone at $0.00/GB and $0.00/hr.",
      "If you run 1 shared NAT Gateway across 2–3 AZs to 'save' $33/mo, you pay an extra $0.02/GB cross-AZ hairpinning tax that quickly dwarfs the hourly NAT fee.",
    ],
    sections: [
      {
        id: "how-the-s3-trap-happens",
        heading: "1. How Private Subnets Accidentally Bill $0.045/GB for S3",
        paragraphs: [
          "Every standard AWS VPC tutorial puts EKS worker nodes and EC2 application servers in private subnets with a default route (`0.0.0.0/0`) pointing to a NAT Gateway. Because Amazon S3 and DynamoDB use public regional IP ranges, every `s3:GetObject` or `s3:PutObject` call from your private subnet matches `0.0.0.0/0` and traverses your NAT Gateway.",
          "Even though both your EC2 instance and your S3 bucket live in `us-east-1`, AWS meters every byte through the NAT Gateway at $0.045/GB. Worse, Amazon ECR stores container image layers in S3 — meaning every Kubernetes pod pull and CI/CD build silently compounds the NAT bill.",
        ],
        table: {
          headers: ["Monthly Private-Subnet S3 Traffic", "Through NAT Gateway ($0.045/GB)", "With S3 Gateway Endpoint", "Annual Savings"],
          rows: [
            ["5 TB / mo", "$230 / mo (+$33 NAT hr)", "$0 / mo", "$2,764 / yr"],
            ["25 TB / mo", "$1,152 / mo (+$33 NAT hr)", "$0 / mo", "$13,824 / yr"],
            ["100 TB / mo", "$4,608 / mo (+$33 NAT hr)", "$0 / mo", "$55,296 / yr"],
          ],
        },
      },
      {
        id: "cross-az-hairpinning",
        heading: "2. The Second Trap: Cross-AZ NAT Hairpinning ($0.02/GB)",
        paragraphs: [
          "Many startups try to save $66/mo by deploying a single NAT Gateway in `us-east-1a` and routing `us-east-1b` and `us-east-1c` private subnets through it. That creates a hidden cross-AZ data transfer tax: AWS charges $0.01/GB out of AZ-b plus $0.01/GB into AZ-a ($0.02/GB total) on top of the $0.045/GB NAT processing fee — pushing effective cost to $0.065/GB.",
          "Above just 3.3 TB/mo of cross-AZ traffic, deploying a local NAT Gateway (or lightweight `fck-nat` t4g.nano instance at ~$3.50/mo) in each AZ pays for itself immediately.",
        ],
      },
      {
        id: "terraform-fix",
        heading: "3. The 6-Line Terraform Fix ($0/hr, $0/GB)",
        paragraphs: [
          "Unlike Interface Endpoints (PrivateLink), which cost ~$7.20/AZ/mo plus $0.01/GB, **Gateway Endpoints** for S3 and DynamoDB are 100% free forever with zero data processing charges and no application code changes. Attach them to every private route table:",
        ],
        code: {
          label: "main.tf — Free AWS S3 & DynamoDB Gateway Endpoints",
          language: "hcl",
          snippet: `resource "aws_vpc_endpoint" "s3" {
  vpc_id            = aws_vpc.main.id
  service_name      = "com.amazonaws.\${var.aws_region}.s3"
  vpc_endpoint_type = "Gateway"
  route_table_ids   = aws_route_table.private[*].id
}

resource "aws_vpc_endpoint" "dynamodb" {
  vpc_id            = aws_vpc.main.id
  service_name      = "com.amazonaws.\${var.aws_region}.dynamodb"
  vpc_endpoint_type = "Gateway"
  route_table_ids   = aws_route_table.private[*].id
}`,
        },
      },
    ],
    faqs: [
      {
        question: "Does adding an S3 Gateway Endpoint cause downtime?",
        answer:
          "No. AWS injects a more specific prefix list route into your private route tables. New connections to S3 immediately take the free Gateway Endpoint path while existing TCP connections drain normally.",
      },
      {
        question: "What about traffic to third-party SaaS APIs (Stripe, OpenAI, Datadog)?",
        answer:
          "Gateway Endpoints only cover S3 and DynamoDB. For high-volume outbound internet API traffic, replacing AWS NAT Gateway ($0.045/GB) with a self-managed fck-nat EC2 Auto Scaling Group (t4g.nano/small) eliminates the $0.045/GB processing fee while keeping full private-subnet egress.",
      },
    ],
  },
  {
    slug: "aws-lambda-pricing-2026-arm-vs-x86-cloud-run",
    title: "AWS Lambda Pricing in 2026: Arm64 vs x86, Concurrency & When Cloud Run Wins",
    shortTitle: "AWS Lambda Pricing 2026: Arm64 vs Cloud Run",
    description:
      "A complete 2026 breakdown of AWS Lambda GB-second tiers, Graviton2 Arm64 savings, cold-start concurrency explosions, and the exact request volume where Google Cloud Run becomes 3–5× cheaper.",
    category: "Serverless & Cloud",
    publishedAt: "2026-12-10",
    updatedAt: "2026-12-10",
    readTimeMin: 6,
    heroImage: "/images/blog/lambda-vs-cloud-run.jpg",
    heroAlt: "3D isometric comparison of many 1:1 AWS Lambda microVMs versus high-concurrency Google Cloud Run container towers",
    tags: ["AWS Lambda", "Google Cloud Run", "Graviton Arm64", "Serverless FinOps", "Cold Starts"],
    simulatorSlug: "serverless-concurrency",
    simulatorTitle: "Live Simulator: AWS Lambda vs. Google Cloud Run Concurrency",
    simulatorCaption:
      "Fire a Traffic Burst ×3 and watch 1:1 Lambda microVMs cold-start and multiply while a single Cloud Run container handles 80 concurrent I/O requests.",
    pairedToolSlug: "aws-lambda-pricing-calculator",
    pairedToolTitle: "AWS Lambda Pricing Calculator (2026 Rate Card)",
    pairedToolSubtitle:
      "Model exact monthly AWS Lambda requests, GB-second volume tiers, Arm64 Graviton savings, ephemeral /tmp, and always-free tier.",
    secondaryLink: { href: "/tools/cloud-run-vs-lambda-cost", label: "Open Cloud Run vs. AWS Lambda Comparison →" },
    takeaways: [
      "Switching AWS Lambda from x86_64 to Arm64 (Graviton2) cuts compute duration cost by 20% immediately — and often runs Node.js, Python, and Go 10–15% faster for a ~30% effective bill reduction.",
      "AWS Lambda executes strictly 1 concurrent request per microVM: if an API waits 250ms on Postgres or OpenAI, you pay for 100% of that idle I/O wait time across every single microVM.",
      "Google Cloud Run handles up to 80–1,000 concurrent requests inside a single container instance — cutting container count and cold starts by 10–40× on I/O-bound web APIs.",
      "Lambda stays unbeatable for spiky, event-driven glue (S3 triggers, SQS workers, low-traffic cron jobs) thanks to its generous 1M requests + 400,000 GB-seconds always-free tier.",
    ],
    sections: [
      {
        id: "lambda-rate-card-2026",
        heading: "1. The 2026 AWS Lambda Rate Card (x86 vs. Arm64 Graviton2)",
        paragraphs: [
          "AWS Lambda bills on two primary dimensions: total invocation requests ($0.20 per 1M requests after the 1M/mo always-free tier) and compute duration measured in GB-seconds (memory allocated in GB × execution time in seconds, rounded up to 1 ms). Ephemeral `/tmp` storage above 512 MB adds $0.0000000309/GB-second.",
          "Arm64 (Graviton2) is strictly 20% cheaper per GB-second across all three monthly volume tiers — with zero code changes for interpreted runtimes like Python and Node.js.",
        ],
        table: {
          headers: ["Monthly Duration Tier", "x86_64 ($ / GB-sec)", "Arm64 Graviton2 ($ / GB-sec)", "Arm64 Savings"],
          rows: [
            ["First 6B GB-sec", "$0.0000166667", "$0.0000133334", "20% cheaper"],
            ["Next 9B GB-sec", "$0.0000150000", "$0.0000120001", "20% cheaper"],
            ["Over 15B GB-sec", "$0.0000133334", "$0.0000106667", "20% cheaper"],
          ],
        },
      },
      {
        id: "concurrency-economics",
        heading: "2. The 1:1 Concurrency Tax: Why Cloud Run Wins on I/O Web APIs",
        paragraphs: [
          "Most production APIs and AI agent backends spend 80–95% of each request waiting on network I/O (PostgreSQL queries, Redis, Stripe, or LLM streaming). Because AWS Lambda locks each microVM to exactly one in-flight request, 200 RPS at 300ms latency requires 60 simultaneous Lambda microVMs — and you pay full GB-second billing on all 60 while their CPUs wait on sockets.",
          "Google Cloud Run routes up to 80 concurrent requests into a single warm container. That same 200 RPS workload fits comfortably on 2–3 Cloud Run containers, slashing compute spend by 60–80% and eliminating 95% of burst cold starts.",
        ],
        callout: {
          title: "Simple Architecture Decision Rule",
          body: "Use AWS Lambda (Arm64) for event-driven pipelines, SQS/EventBridge workers, and bursty endpoints under ~5M requests/mo. Use Cloud Run (or ECS Fargate) for steady I/O-bound REST/GraphQL APIs, WebSockets, and LLM streaming gateways.",
        },
      },
    ],
    faqs: [
      {
        question: "Does AWS Lambda's always-free tier expire after 12 months?",
        answer:
          "No. AWS Lambda's 1,000,000 requests and 400,000 GB-seconds per month free tier is permanently available to all AWS accounts (both x86 and Arm64).",
      },
      {
        question: "How do I cut AWS Lambda cold starts without paying for Provisioned Concurrency?",
        answer:
          "Switch to Arm64, trim bundle size with esbuild/tree-shaking, avoid unnecessary VPC attachments unless accessing RDS/ElastiCache, and use SnapStart (Java, Python, .NET) where supported.",
      },
    ],
  },
];

export function getBlogPost(slug: string): BlogPost | undefined {
  return BLOG_POSTS.find((p) => p.slug === slug);
}

export function blogHref(slug: string): string {
  return `/blog/${slug}`;
}
