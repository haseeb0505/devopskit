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
  category: "AI Infrastructure" | "AWS FinOps" | "Serverless & Cloud" | "Kubernetes FinOps";
  publishedAt: string;
  updatedAt: string;
  readTimeMin: number;
  heroImage: string;
  heroAlt: string;
  tags: string[];
  simulatorSlug:
    | "llm-kv-cache-batching"
    | "aws-nat-gateway-flow"
    | "serverless-concurrency"
    | "prompt-caching-prefix"
    | "k8s-autoscaling"
    | "multi-az-load-balancing";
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
      "Why self-hosting Llama 3.3 70B or Qwen3 drops from $16.72/1M at batch=1 to $1.39/1M at batch=16 — and how KV cache limits trigger preemptions.",
    category: "AI Infrastructure",
    publishedAt: "2026-11-24",
    updatedAt: "2026-12-10",
    readTimeMin: 4,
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
          "The most common mistake engineering teams make when benchmarking a self-hosted LLM on an H100 or A100 is running a single prompt, measuring ~48 tokens/second, and dividing the GPU's hourly rental price by that single stream. At $2.89/hr for a cloud H100, 48 tok/s produces only 172,800 tokens per hour — an eye-watering $16.72 per 1M output tokens, far worse than frontier APIs.",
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
      "Why private-subnet EC2 and EKS traffic to S3 or DynamoDB silently racks up $0.045/GB NAT Gateway fees — and the 6-line Terraform fix to drop it to $0.",
    category: "AWS FinOps",
    publishedAt: "2026-12-02",
    updatedAt: "2026-12-10",
    readTimeMin: 4,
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
      "2026 breakdown of AWS Lambda GB-second tiers, Graviton2 Arm64 savings, cold-start concurrency costs, and when Google Cloud Run becomes 3–5× cheaper.",
    category: "Serverless & Cloud",
    publishedAt: "2026-12-09",
    updatedAt: "2026-12-10",
    readTimeMin: 3,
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
  {
    slug: "llm-prompt-caching-prefix-invalidation-guide",
    title: "LLM Prompt Caching & Prefix Invalidation: How One Timestamp Costs You +25% More",
    shortTitle: "LLM Prompt Caching & Prefix Invalidation Guide",
    description:
      "Why placing a dynamic timestamp at token 0 breaks Claude 3.7, GPT-4o, and Gemini KV prefix caches — plus canonical ordering and break-even math.",
    category: "AI Infrastructure",
    publishedAt: "2026-11-18",
    updatedAt: "2026-12-08",
    readTimeMin: 5,
    heroImage: "/images/blog/prompt-caching-prefix.svg",
    heroAlt: "Architecture diagram comparing stable-first LLM prompt prefix ordering with a cache-busting timestamp at token position 0",
    tags: ["Prompt Caching", "Claude 3.7", "GPT-4o", "KV Prefix", "LLM FinOps"],
    simulatorSlug: "prompt-caching-prefix",
    simulatorTitle: "Live Simulator: LLM Prompt Caching & Prefix Invalidation",
    simulatorCaption:
      "Switch between Claude 3.7, GPT-4o, and Gemini 2.5 Pro, then inject a dynamic timestamp at token 0 to watch cache hit rates collapse and $/1M input spike.",
    pairedToolSlug: "prompt-caching-calculator",
    pairedToolTitle: "Prompt Caching Break-Even Calculator",
    pairedToolSubtitle:
      "Model exact monthly savings, cache-write surcharges, TTL expiry windows, and break-even hit rates across 7 LLM providers.",
    secondaryLink: {
      href: "/tools/gpt-4o-vs-claude-3-7-sonnet-cost",
      label: "Compare GPT-4o vs. Claude 3.7 Caching Crossover →",
    },
    takeaways: [
      "LLM prompt caching hashes exact token prefixes starting from index 0: a single changing token (timestamp, UUID, or user ID) at the top invalidates 100% of downstream cached tokens.",
      "Anthropic Claude charges a +25% cache-write surcharge ($3.75/1M on Claude 3.7 Sonnet) in exchange for a 90% read discount ($0.30/1M) — meaning a busted cache costs 25% more than not caching at all.",
      "Structure every agent prompt in strictly decreasing stability order: static tool JSON schemas → system prompt → shared codebase/document context → dynamic per-request variables at the very end.",
      "Above a 15:1 input-to-output ratio with 80%+ cache hits, Claude 3.7 Sonnet's $0.30/1M cached read price undercuts GPT-4o's $1.25/1M cached read rate despite higher uncached output pricing.",
    ],
    sections: [
      {
        id: "how-kv-prefix-hashing-works",
        heading: "1. How Inference Engines Match Cached KV Prefixes",
        paragraphs: [
          "During the prefill phase of an LLM call, the GPU computes Key and Value attention tensors for every input token across all Transformer layers. Prompt caching stores those computed KV blocks in high-speed HBM or host DRAM keyed by the exact sequence of tokens from position `0` up to a cache breakpoint.",
          "Because Transformer attention is causal (token `i` attends to tokens `0..i-1`), modifying even one token at index `0` changes the mathematical attention state of every single token that follows it. That is why prepending `Current time: 2026-12-08T10:15:02Z` or `Request-ID: req_84a9` to a system prompt silently drops your cache hit rate to **0%**.",
        ],
        table: {
          headers: ["Provider / Model", "Base Input", "Cache Write", "Cache Read", "Min Prefix / TTL"],
          rows: [
            ["Anthropic Claude 3.7 Sonnet", "$3.00 / 1M", "$3.75 / 1M (1.25×)", "$0.30 / 1M (0.10×)", "1,024 tok · 5m (sliding)"],
            ["OpenAI GPT-4o", "$2.50 / 1M", "$2.50 / 1M (1.00×)", "$1.25 / 1M (0.50×)", "1,024 tok · 5–10m auto"],
            ["Google Gemini 2.5 Pro", "$1.25 / 1M", "Storage/hr or implicit", "$0.31 / 1M (0.25×)", "2,048 tok · configurable"],
            ["DeepSeek V3 / R1", "$0.27–$0.55 / 1M", "Base rate (1.00×)", "75–90% discount", "Automatic prefix match"],
          ],
        },
      },
      {
        id: "write-surcharge-breakeven",
        heading: "2. The Write-Surcharge Break-Even Formula",
        paragraphs: [
          "On OpenAI and DeepSeek, caching is automatic with zero write surcharge—so you can never lose money on a cache miss. On Anthropic Claude, however, every cache write pays a **+25% surcharge** (`1.25×` base input) while every subsequent read inside the 5-minute TTL pays `0.10×` (and refreshes the 5-minute timer).",
          "With `1` write followed by `R` reads, your effective multiplier is `(1.25 + 0.10 × R) / (1 + R)`. At `R = 0` (every request misses), you pay **1.25×** (+25% penalty). At `R = 1` (just one cache hit before TTL expiry), effective cost drops to **0.675×** (32.5% savings). At `R = 20`, effective cost plunges to **0.155×** (84.5% savings).",
        ],
        callout: {
          title: "Production Rule for Low-Traffic Endpoints",
          body: "Only enable explicit Anthropic cache breakpoints when your endpoint averages at least 1 request every 3–4 minutes per shared prefix key. For sparse cron jobs running once an hour, omit `cache_control` or you will pay the +25% write surcharge with zero reads.",
        },
      },
      {
        id: "canonical-prompt-layout",
        heading: "3. Canonical Stable-First Prompt Layout (Production Pattern)",
        paragraphs: [
          "Audit your prompt builder and enforce a strict invariant: static content first, volatile per-request metadata last. Sort JSON keys deterministically when serializing tool schemas so multi-worker deployments produce identical token sequences.",
        ],
        code: {
          label: "prompt-builder.ts — Stable-First Anthropic Cache Breakpoint Pattern",
          language: "typescript",
          snippet: `const messages = [
  {
    role: "system",
    content: [
      {
        type: "text",
        text: STATIC_SYSTEM_INSTRUCTIONS + CANONICAL_TOOL_DOCS, // 12,000 stable tokens
        cache_control: { type: "ephemeral" }, // ← Breakpoint right before dynamic data
      },
    ],
  },
  {
    role: "user",
    // Keep volatile timestamps, tenant IDs, and fresh RAG chunks strictly AFTER the breakpoint
    content: \`[utc=\${new Date().toISOString()} tenant=\${tenantId}]\\n\${userQuery}\`,
  },
];`,
        },
      },
    ],
    faqs: [
      {
        question: "Does prompt caching also reduce Time-To-First-Token (TTFT) latency?",
        answer:
          "Yes. Skipping prefill computation on a 20,000–50,000 token prefix typically cuts TTFT by 50–80%, turning a 3-second prefill pause into a ~500ms response start.",
      },
      {
        question: "Why did my cache hit rate drop after deploying a minor tool schema tweak?",
        answer:
          "Because tool definitions sit at the beginning of the prompt, editing even one parameter description changes the prefix hash for all subsequent tokens. Group tool changes into planned releases rather than dynamically injecting per-user tool lists.",
      },
    ],
  },
  {
    slug: "karpenter-vs-cluster-autoscaler-eks-bin-packing",
    title: "Karpenter vs. Cluster Autoscaler on AWS EKS: Quantifying DaemonSet Tax & Spot Savings",
    shortTitle: "Karpenter vs. Cluster Autoscaler EKS Guide",
    description:
      "How Karpenter cuts AWS EKS compute bills by 35–70% via heterogeneous EC2 bin-packing, lower DaemonSet overhead, and safe Spot consolidation.",
    category: "Kubernetes FinOps",
    publishedAt: "2026-11-29",
    updatedAt: "2026-12-09",
    readTimeMin: 5,
    heroImage: "/images/blog/karpenter-vs-ca.svg",
    heroAlt: "Side-by-side Kubernetes bin-packing diagram comparing fragmented Cluster Autoscaler nodes against right-sized Karpenter nodes",
    tags: ["Kubernetes", "Karpenter", "AWS EKS", "Cluster Autoscaler", "Spot Instances"],
    simulatorSlug: "k8s-autoscaling",
    simulatorTitle: "Live Simulator: Karpenter vs. Cluster Autoscaler",
    simulatorCaption:
      "Trigger a +24 Pod Spike and then a Traffic Drop to race Karpenter's 35s EC2 Fleet provisioning and consolidation against Cluster Autoscaler's fixed ASGs.",
    pairedToolSlug: "k8s-karpenter-bin-packing-simulator",
    pairedToolTitle: "Karpenter vs. Cluster Autoscaler Cost Simulator",
    pairedToolSubtitle:
      "Model your exact pod CPU/RAM requests, DaemonSet overhead, Graviton mix, and Spot discount to calculate monthly EKS savings.",
    secondaryLink: {
      href: "/tools/k8s-node-bin-packing",
      label: "Open K8s Node Bin-Packing Calculator →",
    },
    takeaways: [
      "Cluster Autoscaler scales homogeneous AWS Auto Scaling Groups, stranding 30–50% of CPU or RAM whenever pods have mixed CPU-to-memory ratios.",
      "Every extra worker node duplicates kube-reserved overhead plus observability/CNI DaemonSets (~0.5 vCPU and 1.5 GiB RAM per node) — packing pods onto fewer larger nodes slashes that tax.",
      "Karpenter calls the EC2 Fleet API directly (30–50s pod startup vs. 2–4 min on ASGs) and continuously consolidates underutilized nodes without waiting on Cluster Autoscaler's 10-minute cooldown.",
      "Always pair `WhenEmptyOrUnderutilized` consolidation with explicit `disruption.budgets` and 15+ diversified Spot instance types so traffic drops never cause cascading pod evictions.",
    ],
    sections: [
      {
        id: "the-fragmentation-and-daemonset-tax",
        heading: "1. The Two Hidden Taxes in Fixed EKS Node Groups",
        paragraphs: [
          "When platform teams audit an AWS EKS bill, total EC2 spend is almost always 35–55% higher than the raw sum of container CPU and memory requests. Two structural mechanisms drive that gap: **2D bin-packing fragmentation** and the **per-node DaemonSet tax**.",
          "If your cluster runs a uniform `m6i.xlarge` node group (1:4 vCPU-to-GiB ratio), compute-heavy Go/Rust services (1:2 ratio) fill CPU first and strand 50% of RAM, while memory-heavy JVM or caching workers (1:8 ratio) fill RAM first and strand 50% of CPU. Meanwhile, every single node runs `kubelet`, `aws-node`, Fluent Bit, and Datadog/Prometheus agents before a single business pod schedules.",
        ],
        table: {
          headers: ["Cluster Setup (120 Mixed Pods)", "Nodes Needed", "DaemonSet Overhead", "Avg Node Util", "Monthly EC2 Spend"],
          rows: [
            ["Cluster Autoscaler (m6i.2xlarge)", "18 nodes", "9.0 vCPU / 27 GiB", "58%", "~$5,050 / mo"],
            ["Karpenter On-Demand (c7g + r7g)", "7 nodes", "3.5 vCPU / 10.5 GiB", "86%", "~$3,180 / mo (-37%)"],
            ["Karpenter Spot + OD Fallback", "7 nodes", "3.5 vCPU / 10.5 GiB", "86%", "~$1,490 / mo (-70%)"],
          ],
        },
      },
      {
        id: "consolidation-and-spot-safety",
        heading: "2. Safe Consolidation & Spot Diversification in Production",
        paragraphs: [
          "Cluster Autoscaler only removes a node when utilization stays below 50% for 10 consecutive minutes—and it cannot replace a half-empty `m6i.4xlarge` with a smaller `m6i.2xlarge`. Karpenter continuously evaluates whether pending or running pods fit on cheaper or fewer nodes, draining and replacing instances automatically while honoring Kubernetes `PodDisruptionBudget` rules.",
          "For Spot reliability, never pin a NodePool to 1–2 instance types. Allowing Karpenter to select across `c6i`, `c7i`, `c7g`, `m6i`, `m7g`, and `r7g` families from `large` through `8xlarge` gives AWS EC2 Fleet dozens of independent capacity pools, reducing Spot interruption risk dramatically.",
        ],
        callout: {
          title: "Do Not Consolidate Stateful Workloads Aggressively",
          body: "Create two Karpenter NodePools: one for stateless APIs (`consolidationPolicy: WhenEmptyOrUnderutilized`) and a second for databases, queues, or long-running batch jobs (`consolidationPolicy: WhenEmpty`, On-Demand only).",
        },
      },
      {
        id: "production-nodepool-yaml",
        heading: "3. Production-Ready Karpenter NodePool Manifest",
        paragraphs: [
          "Below is a battle-tested Karpenter v1 `NodePool` configuration combining diversified Graviton/x86 Spot capacity with a 10% disruption budget guardrail:",
        ],
        code: {
          label: "karpenter-nodepool.yaml — Diversified Spot + Safe Consolidation Budget",
          language: "yaml",
          snippet: `apiVersion: karpenter.sh/v1
kind: NodePool
metadata:
  name: stateless-general
spec:
  template:
    spec:
      requirements:
        - key: karpenter.sh/capacity-type
          operator: In
          values: ["spot", "on-demand"]
        - key: karpenter.k8s.aws/instance-category
          operator: In
          values: ["c", "m", "r"]
        - key: karpenter.k8s.aws/instance-generation
          operator: Gt
          values: ["5"]
      nodeClassRef:
        group: karpenter.k8s.aws
        kind: EC2NodeClass
        name: default
  disruption:
    consolidationPolicy: WhenEmptyOrUnderutilized
    consolidateAfter: 45s
    budgets:
      - nodes: "10%"`,
        },
      },
    ],
    faqs: [
      {
        question: "Should I run Karpenter controller pods on Karpenter-managed nodes?",
        answer:
          "No. Always run the Karpenter controller itself on a tiny 2-node EKS Managed Node Group or AWS Fargate profile so a cluster scale-down or Spot interruption can never evict the autoscaler.",
      },
      {
        question: "Does Karpenter work with Horizontal Pod Autoscaler (HPA)?",
        answer:
          "Yes—they complement each other. HPA scales pod replica counts based on CPU, memory, or custom RPS metrics, and Karpenter immediately provisions right-sized EC2 nodes for the newly unschedulable pods.",
      },
    ],
  },
  {
    slug: "eliminate-aws-cross-az-networking-tax-kubernetes",
    title: "Eliminating the Hidden $0.02/GB AWS Cross-AZ Networking Tax in Kubernetes",
    shortTitle: "Eliminating AWS Cross-AZ Networking Tax",
    description:
      "Why 3-AZ Round Robin silently taxes 66.7% of internal AWS traffic at $0.02/GB — and how Kubernetes PreferClose cuts cross-AZ spend to $0.",
    category: "AWS FinOps",
    publishedAt: "2026-12-06",
    updatedAt: "2026-12-10",
    readTimeMin: 4,
    heroImage: "/images/blog/multi-az-cross-az-tax.svg",
    heroAlt: "3-Availability-Zone AWS network diagram comparing 66.7 percent cross-AZ Round Robin transfer against local AZ-aware routing",
    tags: ["AWS Networking", "Cross-AZ Tax", "Kubernetes", "Load Balancing", "Topology Aware Routing"],
    simulatorSlug: "multi-az-load-balancing",
    simulatorTitle: "Live Simulator: Multi-AZ Load Balancing & Cross-AZ Tax",
    simulatorCaption:
      "Switch from Round Robin to AZ-Aware routing, crash a backend server to watch automatic failover, and track the live $/mo cross-AZ transfer meter.",
    pairedToolSlug: "cloud-egress-cost-calculator",
    pairedToolTitle: "Multi-Cloud Egress & Networking Cost Calculator",
    pairedToolSubtitle:
      "Model monthly AWS, GCP, and Azure data transfer tiers alongside zero-egress alternatives with CSV export.",
    secondaryLink: {
      href: "/simulators/rate-limiter-retry-storm",
      label: "Try the API Rate Limiter & Retry Storm Simulator →",
    },
    takeaways: [
      "In a 3-AZ AWS cluster, default Round Robin routing sends 66.7% (2 out of 3) of internal RPC, Kafka, Redis, and service-to-service packets across Availability Zone boundaries.",
      "AWS bills inter-AZ traffic at $0.01/GB outbound plus $0.01/GB inbound ($0.02/GB round-trip) — turning 100 TB/month of internal microservice traffic into ~$1,365/month in silent transfer fees.",
      "Enabling Kubernetes `trafficDistribution: PreferClose` (or Envoy/Istio locality-weighted routing) keeps requests inside the local AZ at $0.00/GB while still failing over automatically during an AZ outage.",
      "Always pair AZ-aware routing with `topologySpreadConstraints` so every Availability Zone maintains balanced pod capacity and never overloads a single zone.",
    ],
    sections: [
      {
        id: "the-66-percent-math",
        heading: "1. The 66.7% Math Behind AWS DataTransfer-Regional-Bytes",
        paragraphs: [
          "High-availability AWS architectures spread worker nodes evenly across three Availability Zones (`us-east-1a`, `us-east-1b`, `us-east-1c`). By default, `kube-proxy` and standard Round Robin load balancers treat every healthy pod endpoint in the cluster identically—regardless of which zone the caller lives in.",
          "With uniform Round Robin across 3 zones, only **1/3 (33.3%)** of requests land on a local pod in the same AZ. The remaining **2/3 (66.7%)** cross an AZ boundary, triggering AWS's `$0.01/GB` out + `$0.01/GB` in (`$0.02/GB` total) regional data transfer line item (`USE1-DataTransfer-Regional-Bytes`) plus ~1–2ms of extra network RTT.",
        ],
        table: {
          headers: ["Monthly Internal Cluster Traffic", "Round Robin (66.7% Cross-AZ)", "AZ-Aware (PreferClose)", "Annual Savings"],
          rows: [
            ["25 TB / mo", "~$341 / mo", "$0 / mo", "$4,096 / yr"],
            ["100 TB / mo", "~$1,365 / mo", "$0 / mo", "$16,384 / yr"],
            ["500 TB / mo (Kafka / Mesh)", "~$6,827 / mo", "$0 / mo", "$81,920 / yr"],
          ],
        },
      },
      {
        id: "alb-vs-nlb-vs-pod-traffic",
        heading: "2. Which AWS Traffic Paths Actually Trigger Cross-AZ Charges?",
        paragraphs: [
          "Not every hop in AWS is billed identically. **Application Load Balancers (ALBs)** waive cross-AZ data transfer fees between the ALB nodes and EC2/EKS targets—even with cross-zone load balancing enabled. However, **Network Load Balancers (NLBs)** with cross-zone enabled, **pod-to-pod microservice calls**, **Kafka/Elasticsearch replication**, **Redis/ElastiCache reads**, and **shared NAT Gateways** all incur the full `$0.02/GB` cross-AZ tax.",
          "If your Cost Explorer shows `DataTransfer-Regional-Bytes` exceeding 10–15% of your EC2 compute bill, chatty internal services, Kafka consumers reading from remote-AZ brokers, or a single shared NAT Gateway are almost always the culprits.",
        ],
        callout: {
          title: "Quick Kafka & Redis Win",
          body: "In Apache Kafka (2.4+), set `client.rack` on consumers to match the node's AZ (`topology.kubernetes.io/zone`) and enable `RackAwareReplicaSelector` so consumers read from local-AZ followers instead of crossing zones for every message.",
        },
      },
      {
        id: "kubernetes-prefer-close-yaml",
        heading: "3. Enabling Topology-Aware Routing in Kubernetes",
        paragraphs: [
          "Modern Kubernetes (1.31+) replaces legacy topology annotations with the clean `trafficDistribution: PreferClose` field on Service specs. Combine it with `topologySpreadConstraints` on your Deployment so every zone has enough local replicas to absorb traffic without skew:",
        ],
        code: {
          label: "service-prefer-close.yaml — Zero-Cross-AZ Kubernetes Service + Spread",
          language: "yaml",
          snippet: `apiVersion: v1
kind: Service
metadata:
  name: orders-api
spec:
  selector:
    app: orders-api
  trafficDistribution: PreferClose # Keeps traffic in-AZ; auto-spills on outage
  ports:
    - port: 80
      targetPort: 8080
---
# Pair on Deployment spec.template.spec:
topologySpreadConstraints:
  - maxSkew: 1
    topologyKey: topology.kubernetes.io/zone
    whenUnsatisfiable: ScheduleAnyway
    labelSelector:
      matchLabels:
        app: orders-api`,
        },
      },
    ],
    faqs: [
      {
        question: "What happens if all pods in one Availability Zone crash when PreferClose is enabled?",
        answer:
          "Kubernetes EndpointSlice controllers immediately detect that the local zone has zero healthy endpoints and route traffic to healthy pods in surviving Availability Zones automatically—preserving multi-AZ resilience.",
      },
      {
        question: "Should I disable cross-zone load balancing on an AWS NLB?",
        answer:
          "Only if your backend targets are evenly distributed across all enabled AZs and have headroom to handle zonal traffic spikes. If one AZ has significantly fewer targets, disabling cross-zone load balancing can create uneven CPU hot spots.",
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
