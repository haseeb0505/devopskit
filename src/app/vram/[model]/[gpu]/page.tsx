import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, CheckCircle2, ChevronRight, Terminal, Zap } from "lucide-react";
import {
  GPUS,
  getModelById,
  getGpuById,
  buildQuantizationTable,
  getFeasibleModelGpuPairs,
  kvBytesPerToken,
} from "@/lib/calculators/vllmHardware";
import { siteConfig } from "@/config/site";

export function generateStaticParams() {
  return getFeasibleModelGpuPairs().map(({ model, gpu }) => ({
    model: model.id,
    gpu: gpu.id,
  }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ model: string; gpu: string }>;
}): Promise<Metadata> {
  const { model: modelId, gpu: gpuId } = await params;
  const model = getModelById(modelId);
  const gpu = getGpuById(gpuId);
  if (!model || !gpu) return {};

  const rows = buildQuantizationTable(model, gpu);
  const best = rows.find((r) => r.precision === "fp8" && r.minGpus === 1)
    ?? rows.find((r) => r.precision === "awq-4bit" && r.minGpus !== null)
    ?? rows.find((r) => r.minGpus !== null);
  if (!best || !best.minGpus) return {};

  const title = `${model.shortName} on ${gpu.shortName}: VRAM & Cost`;
  const description = `Run ${model.shortName} on ${gpu.shortName}: ${best.minGpus}× ${gpu.shortName} in ${best.label} (~${best.estimatedTokPerSec} tok/s, $${best.hourlyOnDemand.toFixed(2)}/hr). Full FP16, FP8, AWQ INT4, and GGUF VRAM table.`;
  const url = `${siteConfig.url}/vram/${model.id}/${gpu.id}`;
  const ogImage = `${siteConfig.url}/og-default.jpg`;

  return {
    title,
    description,
    robots: { index: false, follow: true },
    alternates: { canonical: url },
    openGraph: {
      title,
      description,
      url,
      type: "article",
      images: [{ url: ogImage, width: 1200, height: 675, alt: title }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [ogImage],
    },
  };
}

export default async function ModelOnGpuPage({
  params,
}: {
  params: Promise<{ model: string; gpu: string }>;
}) {
  const { model: modelId, gpu: gpuId } = await params;
  const model = getModelById(modelId);
  const gpu = getGpuById(gpuId);
  if (!model || !gpu) notFound();

  const rows = buildQuantizationTable(model, gpu);
  const feasibleRows = rows.filter((r) => r.minGpus !== null);
  if (feasibleRows.length === 0) notFound();

  // Pick recommended production config: prefer FP8 on 1 GPU if native FP8, else AWQ 4-bit, else smallest fitting
  const recommended =
    (gpu.supportsNativeFp8 ? rows.find((r) => r.precision === "fp8" && r.fitsSingleGpu) : undefined) ??
    rows.find((r) => r.precision === "awq-4bit" && r.minGpus !== null) ??
    feasibleRows[0];

  const recGpus = recommended.minGpus ?? 1;
  const fp16Row = rows.find((r) => r.precision === "fp16")!;
  const fp8Row = rows.find((r) => r.precision === "fp8")!;
  const q4Row = rows.find((r) => r.precision === "awq-4bit")!;
  const kvKbFp8 = (kvBytesPerToken(model, "fp8") / 1024).toFixed(1);

  const quantFlag =
    recommended.precision === "fp8"
      ? "--quantization fp8"
      : recommended.precision === "awq-4bit"
        ? "--quantization awq"
        : "";

  const vllmCmd = [
    `vllm serve ${model.huggingfaceId}`,
    recGpus > 1 ? `--tensor-parallel-size ${recGpus}` : "",
    quantFlag,
    `--kv-cache-dtype fp8`,
    `--max-model-len ${Math.min(32768, recommended.maxContextTokens || 8192)}`,
    `--gpu-memory-utilization 0.90`,
  ]
    .filter(Boolean)
    .join(" \\\n  ");

  // Sibling GPU alternatives for the same model
  const alternatives = GPUS.filter((g) => g.id !== gpu.id)
    .map((g) => {
      const r = buildQuantizationTable(model, g);
      const q4 = r.find((x) => x.precision === "awq-4bit")!;
      return { gpu: g, q4 };
    })
    .filter((x) => x.q4.minGpus !== null)
    .slice(0, 4);

  const faqs = [
    {
      question: `Can a single ${gpu.shortName} (${gpu.vramGiB} GB) run ${model.name}?`,
      answer: q4Row.fitsSingleGpu
        ? `Yes. 1× ${gpu.name} fits ${model.name} in ${q4Row.label} (${q4Row.weightsGiB} GiB weights) with room for up to ${q4Row.maxContextTokens.toLocaleString()} tokens of FP8 KV cache at ~${q4Row.estimatedTokPerSec} tokens/sec.${fp8Row.fitsSingleGpu ? ` It also fits in FP8 (${fp8Row.weightsGiB} GiB) on a single card.` : ""}`
        : `No. Even in 4-bit (${q4Row.weightsGiB} GiB weights), ${model.name} exceeds a single ${gpu.vramGiB} GB ${gpu.shortName}. You need at least ${q4Row.minGpus}× ${gpu.shortName} (${(q4Row.minGpus ?? 1) * gpu.vramGiB} GB total VRAM) with Tensor Parallelism.`,
    },
    {
      question: `How fast is ${model.shortName} on ${recGpus}× ${gpu.shortName}?`,
      answer: `In ${recommended.label} on ${recGpus}× ${gpu.shortName} (${(gpu.memoryBandwidthTBps * recGpus).toFixed(1)} TB/s aggregate memory bandwidth), single-stream decode is memory-bandwidth-bound at roughly ~${recommended.estimatedTokPerSec} tokens/sec.${model.architecture === "MoE" ? ` Because ${model.shortName} is a sparse MoE (${model.activeParametersB}B active of ${model.parametersB}B total), each token reads only active expert weights.` : ""}`,
    },
    {
      question: `How much does it cost to host ${model.shortName} on ${gpu.shortName} in the cloud?`,
      answer: `Running ${recGpus}× ${gpu.name} (${recommended.label}) costs roughly $${recommended.hourlyOnDemand.toFixed(2)}/hr ($${recommended.monthlyOnDemand.toLocaleString()}/month on-demand, or ~$${recommended.monthlySpot.toLocaleString()}/month on spot instances via ${gpu.cloudProvider}).`,
    },
    {
      question: `Should I use FP8 or AWQ 4-bit for ${model.shortName} on ${gpu.shortName}?`,
      answer:
        gpu.supportsNativeFp8 && fp8Row.minGpus !== null && fp8Row.minGpus === q4Row.minGpus
          ? `Use FP8 — ${gpu.shortName} has native FP8 tensor cores and requires the same GPU count (${fp8Row.minGpus}×) as 4-bit while preserving near-FP16 accuracy.`
          : !gpu.supportsNativeFp8
            ? `${gpu.shortName} lacks native FP8 tensor cores, so AWQ 4-bit (${q4Row.minGpus}× GPU, ${q4Row.weightsGiB} GiB) or FP16 (${fp16Row.minGpus ? `${fp16Row.minGpus}× GPU` : ">8× GPU"}) is preferred.`
            : `AWQ 4-bit cuts GPU count to ${q4Row.minGpus}× ($${q4Row.hourlyOnDemand.toFixed(2)}/hr), while FP8 needs ${fp8Row.minGpus ? `${fp8Row.minGpus}× ($${fp8Row.hourlyOnDemand.toFixed(2)}/hr)` : ">8× GPUs"}. Choose 4-bit for lowest cost or FP8 if you have the extra VRAM budget.`,
    },
  ];

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: siteConfig.url },
          { "@type": "ListItem", position: 2, name: "VRAM Guides", item: `${siteConfig.url}/vram` },
          { "@type": "ListItem", position: 3, name: model.name, item: `${siteConfig.url}/vram/${model.id}` },
          {
            "@type": "ListItem",
            position: 4,
            name: gpu.shortName,
            item: `${siteConfig.url}/vram/${model.id}/${gpu.id}`,
          },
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

  return (
    <div className="bg-slate-50 min-h-screen py-10 sm:py-14">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        {/* Breadcrumb */}
        <nav className="flex flex-wrap items-center gap-2 text-xs text-slate-500 font-mono">
          <Link href="/" className="hover:text-blue-600">Home</Link>
          <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
          <Link href="/vram" className="hover:text-blue-600">VRAM Guides</Link>
          <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
          <Link href={`/vram/${model.id}`} className="hover:text-blue-600">{model.shortName}</Link>
          <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
          <span className="text-slate-800 font-medium">{gpu.shortName}</span>
        </nav>

        {/* Header */}
        <header className="space-y-3 border-b border-slate-200 pb-6">
          <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
            <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 font-semibold inline-flex items-center gap-1">
              <CheckCircle2 className="h-3.5 w-3.5" />
              {recommended.fitsSingleGpu
                ? `Fits on 1× ${gpu.shortName} (${recommended.label})`
                : `Fits on ${recGpus}× ${gpu.shortName} (${recommended.label})`}
            </span>
            <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200">
              {gpu.vramGiB} GB {gpu.memoryType} • {gpu.memoryBandwidthTBps} TB/s
            </span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
            Running {model.name} on {gpu.name}
          </h1>
          <p className="text-base text-slate-600 max-w-3xl leading-relaxed">
            Exact VRAM requirements, quantization table (FP16, FP8, AWQ INT4, GGUF Q4), max context window, estimated
            tokens/sec, and cloud rental cost for serving {model.shortName} on {gpu.shortName}.
          </p>
        </header>

        {/* Key Metrics Strip */}
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-5 rounded-2xl bg-white border border-slate-200">
            <div className="text-[11px] font-mono uppercase text-slate-500">Recommended Setup</div>
            <div className="text-2xl font-extrabold text-slate-900 font-mono mt-1">
              {recGpus}× {gpu.shortName}
            </div>
            <div className="text-xs text-slate-500 mt-0.5">
              {recommended.label} ({recGpus * gpu.vramGiB} GB VRAM)
            </div>
          </div>
          <div className="p-5 rounded-2xl bg-white border border-slate-200">
            <div className="text-[11px] font-mono uppercase text-slate-500">Est. Decode Speed</div>
            <div className="text-2xl font-extrabold text-blue-700 font-mono mt-1">
              ~{recommended.estimatedTokPerSec} tok/s
            </div>
            <div className="text-xs text-slate-500 mt-0.5">Single-stream memory-bound</div>
          </div>
          <div className="p-5 rounded-2xl bg-white border border-slate-200">
            <div className="text-[11px] font-mono uppercase text-slate-500">Max Context (FP8 KV)</div>
            <div className="text-2xl font-extrabold text-slate-900 font-mono mt-1">
              {(recommended.maxContextTokens / 1024).toFixed(0)}k
            </div>
            <div className="text-xs text-slate-500 mt-0.5">{kvKbFp8} KB/token KV cache</div>
          </div>
          <div className="p-5 rounded-2xl bg-white border border-slate-200">
            <div className="text-[11px] font-mono uppercase text-slate-500">Cloud Cost (On-Demand)</div>
            <div className="text-2xl font-extrabold text-emerald-700 font-mono mt-1">
              ${recommended.hourlyOnDemand.toFixed(2)}/hr
            </div>
            <div className="text-xs text-slate-500 mt-0.5">
              ~${recommended.monthlySpot.toLocaleString()}/mo spot
            </div>
          </div>
        </section>

        {/* Full 4-Quantization Table */}
        <section className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h2 className="text-xl font-bold text-slate-900">
                {model.shortName} on {gpu.shortName} — Quantization Breakdown
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Includes 8k baseline FP8 KV cache + 2 GiB/GPU CUDA runtime overhead at 90% VRAM utilization.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link
                href={`/simulators/llm-kv-cache-batching?model=${model.id}&gpu=${gpu.id}&prec=${recommended.precision}&tp=${recGpus}`}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 transition-colors w-fit"
              >
                <Zap className="h-3.5 w-3.5" />
                Simulate Live →
              </Link>
              <Link
                href={`/tools/vllm-gpu-hardware-profiler?model=${model.id}&gpu=${gpu.id}&prec=${recommended.precision}&tp=${recGpus}`}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 transition-colors w-fit"
              >
                Open in Profiler
              </Link>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse font-mono">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500 font-sans">
                  <th className="py-2.5 pr-4 font-semibold">Quantization</th>
                  <th className="py-2.5 px-3 font-semibold">Weights</th>
                  <th className="py-2.5 px-3 font-semibold">Min GPUs</th>
                  <th className="py-2.5 px-3 font-semibold">Max Context</th>
                  <th className="py-2.5 px-3 font-semibold">Est. Speed</th>
                  <th className="py-2.5 px-3 font-semibold">Monthly (On-Demand)</th>
                  <th className="py-2.5 pl-3 font-semibold">Monthly (Spot)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {rows.map((r) => (
                  <tr
                    key={r.precision}
                    className={r.precision === recommended.precision ? "bg-blue-50/50" : ""}
                  >
                    <td className="py-3 pr-4 font-sans">
                      <div className="font-semibold text-slate-900">{r.label}</div>
                      <div className="text-[11px] text-slate-500">{r.notes}</div>
                    </td>
                    <td className="py-3 px-3">{r.weightsGiB.toFixed(1)} GiB</td>
                    <td className="py-3 px-3">
                      {r.minGpus ? (
                        <span
                          className={`px-2 py-0.5 rounded font-semibold ${
                            r.fitsSingleGpu
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-amber-50 text-amber-800"
                          }`}
                        >
                          {r.minGpus}× {gpu.shortName}
                        </span>
                      ) : (
                        <span className="text-rose-600 font-semibold">&gt;8× (Won&apos;t fit)</span>
                      )}
                    </td>
                    <td className="py-3 px-3">
                      {r.minGpus ? `${(r.maxContextTokens / 1024).toFixed(0)}k tokens` : "—"}
                    </td>
                    <td className="py-3 px-3 font-semibold text-slate-900">
                      {r.minGpus ? `~${r.estimatedTokPerSec} tok/s` : "—"}
                    </td>
                    <td className="py-3 px-3">
                      {r.minGpus ? `$${r.monthlyOnDemand.toLocaleString()}/mo` : "—"}
                    </td>
                    <td className="py-3 pl-3 text-emerald-700 font-semibold">
                      {r.minGpus ? `$${r.monthlySpot.toLocaleString()}/mo` : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Ready-to-run vLLM Command */}
        <section className="bg-slate-900 text-slate-100 rounded-2xl p-6 space-y-3">
          <div className="flex items-center gap-2 text-xs font-mono text-emerald-400">
            <Terminal className="h-4 w-4" />
            <span>Recommended vLLM Serve Command ({recGpus}× {gpu.shortName}, {recommended.label})</span>
          </div>
          <pre className="text-xs font-mono overflow-x-auto leading-relaxed text-slate-100">
            <code>{vllmCmd}</code>
          </pre>
        </section>

        {/* FAQs */}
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

        {/* Alternative GPUs for the same model */}
        <section className="pt-8 border-t border-slate-200 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-slate-900">
              Other GPUs for {model.shortName}
            </h2>
            <Link href={`/vram/${model.id}`} className="text-xs font-semibold text-blue-600 hover:underline">
              All {model.shortName} GPUs →
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
            {alternatives.map(({ gpu: alt, q4 }) => (
              <Link
                key={alt.id}
                href={`/vram/${model.id}/${alt.id}`}
                className="group p-4 rounded-xl bg-white border border-slate-200 hover:border-blue-300 transition-colors"
              >
                <div className="text-sm font-semibold text-slate-900 group-hover:text-blue-600">
                  {alt.shortName} ({alt.vramGiB} GB)
                </div>
                <div className="text-xs text-slate-500 font-mono mt-1">
                  {q4.minGpus}× GPU • ~{q4.estimatedTokPerSec} tok/s
                </div>
                <div className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-blue-600">
                  ${q4.hourlyOnDemand.toFixed(2)}/hr <ArrowRight className="h-3 w-3" />
                </div>
              </Link>
            ))}
          </div>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-5 text-xs text-slate-600">
          <p>
            <strong className="text-slate-900">Hardware &amp; Inference References:</strong>{" "}
            <a
              href="https://docs.vllm.ai/en/latest/configuration/optimization.html"
              target="_blank"
              rel="noopener noreferrer"
              className="text-blue-600 hover:underline"
            >
              vLLM Optimization &amp; KV Cache Docs
            </a>{" "}
            &middot;{" "}
            <a
              href="https://www.nvidia.com/en-us/data-center/h200/"
              target="_blank"
              rel="noopener noreferrer"
              className="text-blue-600 hover:underline"
            >
              NVIDIA H200 Data Center GPUs
            </a>{" "}
            &middot;{" "}
            <a
              href="https://www.amd.com/en/products/accelerators/instinct/mi300/mi300x.html"
              target="_blank"
              rel="noopener noreferrer"
              className="text-blue-600 hover:underline"
            >
              AMD Instinct MI300X Specs
            </a>
          </p>
        </section>
      </div>
    </div>
  );
}
