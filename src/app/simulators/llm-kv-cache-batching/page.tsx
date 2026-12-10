import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { ChevronRight, Zap } from "lucide-react";
import KvCacheBatchingSimulator from "@/components/simulators/KvCacheBatchingSimulator";
import EmbedButton from "@/components/tools/EmbedButton";
import { siteConfig } from "@/config/site";

const url = `${siteConfig.url}/simulators/llm-kv-cache-batching`;

export const metadata: Metadata = {
  title: "vLLM Continuous Batching & KV Cache Simulator",
  description:
    "Interactive vLLM simulator: compare continuous vs. static batching, watch GPU VRAM blocks and KV preemptions, and calculate live $/1M output tokens.",
  alternates: { canonical: url },
  openGraph: {
    title: "vLLM Continuous Batching & KV Cache Simulator | DevOpsKit",
    description:
      "Visualize PagedAttention KV cache allocation, static batching bubble waste, preemptions, and live $/1M output tokens in your browser.",
    url,
    type: "website",
    images: [{ url: `${siteConfig.url}/og-default.jpg`, width: 1200, height: 675, alt: "vLLM Continuous Batching & KV Cache Simulator" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "vLLM Continuous Batching & KV Cache Simulator | DevOpsKit",
    description:
      "Visualize PagedAttention KV cache allocation, static batching bubble waste, preemptions, and live $/1M output tokens in your browser.",
    images: [`${siteConfig.url}/og-default.jpg`],
  },
};

const faqs = [
  {
    question: "How does vLLM continuous batching differ from static batching?",
    answer:
      "Static batching groups a fixed set of requests and waits until the longest sequence finishes before releasing GPU memory or admitting new requests — leaving fast requests parked in VRAM doing nothing. Continuous (iteration-level) batching frees a request's KV cache blocks the instant it hits an EOS token and immediately slots a queued request into the next forward pass.",
  },
  {
    question: "What causes KV cache preemption (eviction) in vLLM?",
    answer:
      "Every active sequence grows its Key-Value cache on each generated token. If total KV blocks across running sequences reach 100% of available GPU VRAM (after model weights and CUDA overhead), vLLM preempts the most recently scheduled request — discarding or swapping its KV cache and returning it to the waiting queue, which spikes tail latency.",
  },
  {
    question: "Why does batching lower self-hosted LLM cost per 1M tokens?",
    answer:
      "Single-user autoregressive decoding is memory-bandwidth-bound: the GPU must stream all active model weights from HBM for every token generated, leaving compute cores mostly idle. Serving 8–32 requests concurrently amortizes that weight read across the whole batch, multiplying aggregate tokens/sec and slashing cost per 1M output tokens by 5–15×.",
  },
  {
    question: "How much does FP8 KV cache quantization help?",
    answer:
      "Enabling --kv-cache-dtype fp8 cuts KV cache memory per token in half compared to FP16. That doubles the number of concurrent requests or maximum context length that fit in the same GPU VRAM before preemptions occur.",
  },
];

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebApplication",
      name: "LLM Continuous Batching & KV Cache Simulator",
      description:
        "Interactive browser simulation of vLLM continuous batching, static batching bubble waste, PagedAttention KV cache blocks, and real-time GPU cost per 1M output tokens.",
      url,
      applicationCategory: "DeveloperApplication",
      operatingSystem: "All",
      isAccessibleForFree: true,
    },
    {
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: siteConfig.url },
        { "@type": "ListItem", position: 2, name: "Simulators", item: `${siteConfig.url}/simulators` },
        { "@type": "ListItem", position: 3, name: "LLM KV Cache & Batching", item: url },
      ],
    },
    {
      "@type": "FAQPage",
      mainEntity: faqs.map((f) => ({
        "@type": "Question",
        name: f.question,
        acceptedAnswer: { "@type": "Answer", text: f.answer },
      })),
    },
  ],
};

export default function LlmKvCacheBatchingSimulatorPage() {
  return (
    <div className="bg-slate-50 min-h-screen py-8 sm:py-12">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
        {/* Breadcrumb */}
        <nav className="flex items-center gap-2 text-xs text-slate-500 font-mono">
          <Link href="/" className="hover:text-blue-600">Home</Link>
          <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
          <Link href="/simulators" className="hover:text-blue-600">Simulators</Link>
          <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
          <span className="text-slate-800 font-medium">LLM Batching &amp; KV Cache</span>
        </nav>

        {/* Header */}
        <header className="border-b border-slate-200 pb-6 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 font-semibold">
                Interactive Simulator
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 font-semibold inline-flex items-center gap-1">
                <Zap className="h-3 w-3" /> Live $/1M Token Cost
              </span>
            </div>
            <EmbedButton slug="llm-kv-cache-batching" />
          </div>
          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-slate-900 tracking-tight">
            LLM Continuous Batching &amp; KV Cache Simulator
          </h1>
          <p className="text-base text-slate-600 max-w-3xl leading-relaxed">
            Watch requests fill PagedAttention GPU VRAM blocks in real time, compare vLLM continuous batching against
            static batching, trigger KV cache preemptions, and see how batch utilization drives your live cost per
            million output tokens.
          </p>
        </header>

        {/* Interactive Simulator */}
        <Suspense fallback={<div className="h-[520px] rounded-2xl bg-slate-900 animate-pulse" />}>
          <KvCacheBatchingSimulator />
        </Suspense>

        {/* Static SEO Technical Guide */}
        <article className="pt-12 border-t border-slate-200 text-slate-700 leading-relaxed space-y-8 text-sm max-w-4xl">
          <section className="space-y-3">
            <h2 className="text-2xl font-bold text-slate-900">
              How Continuous Batching, PagedAttention &amp; KV Cache Economics Work
            </h2>
            <p>
              When self-hosting open-weight LLMs with <strong>vLLM</strong>, <strong>SGLang</strong>, or{" "}
              <strong>TensorRT-LLM</strong>, your cost per million tokens is governed by two competing forces:
              <strong> batch concurrency</strong> (which amortizes memory-bandwidth weight reads) and{" "}
              <strong>KV cache VRAM capacity</strong> (which caps how many active sequences fit before preemptions hit).
            </p>
            <div className="bg-slate-900 text-slate-100 rounded-xl p-4 font-mono text-xs overflow-x-auto space-y-1">
              <div>Cost per 1M Output Tokens = (GPU_Hourly_Rate / 3600) ÷ Aggregate_Tokens_Per_Sec × 1,000,000</div>
              <div className="text-emerald-400">
                Example (1× H100 @ $2.99/hr): 60 tok/s (batch=1) → $13.84/1M | 600 tok/s (batch=14) → $1.38/1M
              </div>
            </div>
          </section>

          <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-4 rounded-xl bg-white border border-slate-200 space-y-1.5">
              <h3 className="font-bold text-slate-900">1. Static Batching Bubble</h3>
              <p className="text-xs text-slate-600">
                In naive static batching, short responses finish early but stay pinned in GPU VRAM until the slowest
                straggler completes, wasting both KV cache blocks and GPU compute cycles.
              </p>
            </div>
            <div className="p-4 rounded-xl bg-white border border-slate-200 space-y-1.5">
              <h3 className="font-bold text-slate-900">2. PagedAttention Blocks</h3>
              <p className="text-xs text-slate-600">
                vLLM slices free KV VRAM into fixed-size blocks (like OS virtual memory pages), eliminating contiguous
                pre-allocation waste and letting continuous batching pack 2–4× more concurrent streams.
              </p>
            </div>
            <div className="p-4 rounded-xl bg-white border border-slate-200 space-y-1.5">
              <h3 className="font-bold text-slate-900">3. KV Eviction Cliffs</h3>
              <p className="text-xs text-slate-600">
                When long prompts and growing outputs saturate 100% of KV blocks, the scheduler evicts newer requests
                back to the queue — forcing full prefill recomputation and spiking TTFT.
              </p>
            </div>
          </section>

          <section className="p-5 rounded-2xl bg-white border border-slate-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <h3 className="font-bold text-slate-900 text-base">Need exact cluster sizing or model VRAM tables?</h3>
              <p className="text-xs text-slate-600 mt-0.5">
                Compare exact FP16/FP8/INT4 memory footprints across 12 open-weight models and 8 GPUs.
              </p>
            </div>
            <div className="flex flex-wrap gap-2 shrink-0">
              <Link
                href="/tools/vllm-gpu-hardware-profiler"
                className="px-3.5 py-2 rounded-lg bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700"
              >
                vLLM GPU Profiler
              </Link>
              <Link
                href="/vram"
                className="px-3.5 py-2 rounded-lg border border-slate-300 bg-slate-50 text-slate-800 text-xs font-semibold hover:bg-slate-100"
              >
                12×8 VRAM Guides
              </Link>
            </div>
          </section>

          <section className="space-y-4">
            <h2 className="text-xl font-bold text-slate-900">Frequently Asked Questions</h2>
            <div className="space-y-3">
              {faqs.map((f) => (
                <div key={f.question} className="p-4 rounded-xl bg-white border border-slate-200">
                  <h3 className="font-semibold text-slate-900 text-sm mb-1.5">{f.question}</h3>
                  <p className="text-xs text-slate-600 leading-relaxed">{f.answer}</p>
                </div>
              ))}
            </div>
          </section>
        </article>
      </div>
    </div>
  );
}
