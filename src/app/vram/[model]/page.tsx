import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, ChevronRight, Zap } from "lucide-react";
import {
  POPULAR_MODELS,
  GPUS,
  getModelById,
  weightsGiB,
  kvBytesPerToken,
  buildQuantizationTable,
} from "@/lib/calculators/vllmHardware";
import { siteConfig } from "@/config/site";

export function generateStaticParams() {
  return POPULAR_MODELS.map((m) => ({ model: m.id }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ model: string }>;
}): Promise<Metadata> {
  const { model: modelId } = await params;
  const model = getModelById(modelId);
  if (!model) return {};

  const int4 = weightsGiB(model.parametersB, "awq-4bit").toFixed(0);
  const fp8 = weightsGiB(model.parametersB, "fp8").toFixed(0);
  const fp16 = weightsGiB(model.parametersB, "fp16").toFixed(0);
  const title = `${model.shortName} VRAM & GPU Guide (2026)`;
  const description = `${model.shortName} VRAM requirements: ~${int4} GB (4-bit), ~${fp8} GB (FP8), ~${fp16} GB (FP16) plus KV cache, tok/s, and cloud GPU sizing for RTX 5090, H100, H200, and B200.`;
  const url = `${siteConfig.url}/vram/${model.id}`;
  const ogImage = `${siteConfig.url}/og-default.jpg`;

  return {
    title,
    description,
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

export default async function ModelVramHubPage({
  params,
}: {
  params: Promise<{ model: string }>;
}) {
  const { model: modelId } = await params;
  const model = getModelById(modelId);
  if (!model) notFound();

  const kvFp16Bytes = kvBytesPerToken(model, "fp16");
  const kvFp8Bytes = kvBytesPerToken(model, "fp8");
  const kv8kFp8GiB = (kvFp8Bytes * 8192) / (1024 ** 3);
  const kv32kFp8GiB = (kvFp8Bytes * 32768) / (1024 ** 3);

  const gpuEvaluations = GPUS.map((gpu) => ({
    gpu,
    rows: buildQuantizationTable(model, gpu),
  })).filter((g) => g.rows.some((r) => r.minGpus !== null));

  const bestSingleGpu = gpuEvaluations.find((g) =>
    g.rows.some((r) => r.precision === "awq-4bit" && r.fitsSingleGpu)
  );
  const bestFp8 = gpuEvaluations
    .map((g) => ({ gpu: g.gpu, fp8: g.rows.find((r) => r.precision === "fp8")! }))
    .filter((x) => x.fp8.minGpus !== null)
    .sort((a, b) => a.fp8.hourlyOnDemand - b.fp8.hourlyOnDemand)[0];

  const int4Weights = weightsGiB(model.parametersB, "awq-4bit");
  const fp8Weights = weightsGiB(model.parametersB, "fp8");
  const fp16Weights = weightsGiB(model.parametersB, "fp16");
  const ggufWeights = weightsGiB(model.parametersB, "gguf-q4");

  const faqs = [
    {
      question: `How much VRAM do I need to run ${model.name}?`,
      answer: `${model.name} (${model.parametersB}B parameters) needs roughly ${int4Weights.toFixed(1)} GiB of VRAM for 4-bit (AWQ/INT4) weights, ${fp8Weights.toFixed(1)} GiB for FP8, and ${fp16Weights.toFixed(1)} GiB for FP16/BF16 — plus ~2 GiB/GPU for CUDA overhead and ${kv8kFp8GiB.toFixed(2)} GiB per 8k-context stream (FP8 KV cache).`,
    },
    {
      question: `Can ${model.name} run on a single GPU?`,
      answer: bestSingleGpu
        ? `Yes. The smallest GPU in our catalog that runs ${model.name} on a single card in 4-bit (AWQ) is 1× ${bestSingleGpu.gpu.name} (${bestSingleGpu.gpu.vramGiB} GB VRAM).`
        : `No single current datacenter GPU can hold ${model.name}'s ${int4Weights.toFixed(0)} GiB 4-bit weights alone. You need multi-GPU Tensor Parallelism (starting at ${gpuEvaluations[0]?.rows.find((r) => r.precision === "awq-4bit")?.minGpus ?? 4}× ${gpuEvaluations[0]?.gpu.shortName ?? "H200"}).`,
    },
    {
      question: `What is the cheapest cloud GPU for ${model.name} in FP8?`,
      answer: bestFp8
        ? `${bestFp8.fp8.minGpus}× ${bestFp8.gpu.name} is the lowest-cost FP8 option at ~$${bestFp8.fp8.hourlyOnDemand.toFixed(2)}/hr on-demand (~$${bestFp8.fp8.monthlySpot.toLocaleString()}/mo spot), generating an estimated ~${bestFp8.fp8.estimatedTokPerSec} tokens/sec.`
        : `At FP8 (${fp8Weights.toFixed(0)} GiB), ${model.name} requires an 8× high-VRAM cluster such as 8× H200 (1,128 GB) or 8× MI300X (1,536 GB).`,
    },
    {
      question: `How fast is ${model.name} KV cache growth at 32k context?`,
      answer: `Each 32k-token stream consumes ${kv32kFp8GiB.toFixed(2)} GiB with FP8 KV cache (${(kv32kFp8GiB * 2).toFixed(2)} GiB with FP16 KV cache), based on ${model.numLayers} layers and ${model.kvBytesPerTokenFp16 ? "compressed attention" : `${model.numKeyValueHeads} KV heads (GQA)`}.`,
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

  const otherModels = POPULAR_MODELS.filter((m) => m.id !== model.id).slice(0, 4);

  return (
    <div className="bg-slate-50 min-h-screen py-10 sm:py-14">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        {/* Breadcrumb */}
        <nav className="flex items-center gap-2 text-xs text-slate-500 font-mono">
          <Link href="/" className="hover:text-blue-600">Home</Link>
          <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
          <Link href="/vram" className="hover:text-blue-600">VRAM Guides</Link>
          <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
          <span className="text-slate-800 font-medium">{model.name}</span>
        </nav>

        {/* Hero */}
        <header className="border-b border-slate-200 pb-6 space-y-3">
          <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
            <span className="px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200 font-semibold">
              {model.architecture} • {model.parametersB}B Total
              {model.architecture === "MoE" ? ` (${model.activeParametersB}B Active)` : ""}
            </span>
            <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200">
              {model.numLayers} layers • {model.maxContextWindow.toLocaleString()} max ctx
            </span>
            <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
              {model.huggingfaceId}
            </span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
            {model.name} VRAM Requirements &amp; GPU Guide (2026)
          </h1>
          <p className="text-base text-slate-600 max-w-3xl leading-relaxed">{model.summary}</p>
          <div className="pt-2 flex flex-wrap gap-2.5">
            <Link
              href={`/simulators/llm-kv-cache-batching?model=${model.id}`}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 transition-colors"
            >
              <Zap className="h-3.5 w-3.5" />
              Simulate {model.shortName} Live (KV Cache &amp; $/1M) →
            </Link>
            <Link
              href={`/tools/vllm-gpu-hardware-profiler?model=${model.id}`}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 transition-colors"
            >
              Open in vLLM Profiler
            </Link>
          </div>
        </header>

        {/* Quantization Baseline Table */}
        <section className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
          <div>
            <h2 className="text-xl font-bold text-slate-900">
              {model.name} Memory Footprint by Quantization
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              Weights alone vs. real serving VRAM (weights + 8k FP8 KV cache + ~2 GiB CUDA runtime overhead).
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse font-mono">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500 font-sans">
                  <th className="py-2 pr-4 font-semibold">Precision</th>
                  <th className="py-2 px-3 font-semibold">Weights VRAM</th>
                  <th className="py-2 px-3 font-semibold">8k Context Serving</th>
                  <th className="py-2 px-3 font-semibold">32k Context Serving</th>
                  <th className="py-2 pl-3 font-semibold">Best For</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {[
                  { name: "FP16 / BF16", w: fp16Weights, note: "Zero quantization loss, reference accuracy" },
                  { name: "FP8 (E4M3)", w: fp8Weights, note: "Production vLLM on H100 / H200 / B200 / MI300X / L40S" },
                  { name: "AWQ / INT4", w: int4Weights, note: "Best cost-to-quality ratio for vLLM serving" },
                  { name: "GGUF Q4_K_M", w: ggufWeights, note: "Local Ollama / llama.cpp on consumer GPUs" },
                ].map((row) => (
                  <tr key={row.name}>
                    <td className="py-2.5 pr-4 font-sans font-semibold text-slate-900">{row.name}</td>
                    <td className="py-2.5 px-3">{row.w.toFixed(1)} GiB</td>
                    <td className="py-2.5 px-3 font-semibold text-slate-900">
                      {(row.w + kv8kFp8GiB + 2.0).toFixed(1)} GiB
                    </td>
                    <td className="py-2.5 px-3">{(row.w + kv32kFp8GiB + 2.0).toFixed(1)} GiB</td>
                    <td className="py-2.5 pl-3 font-sans text-slate-600">{row.note}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="text-xs text-slate-500">
            KV cache rate for {model.name}: <strong>{(kvFp16Bytes / 1024).toFixed(1)} KB/token</strong> in FP16, or{" "}
            <strong>{(kvFp8Bytes / 1024).toFixed(1)} KB/token</strong> with{" "}
            <code className="font-mono bg-slate-100 px-1 py-0.5 rounded">--kv-cache-dtype fp8</code>.
          </p>
        </section>

        {/* GPU Compatibility Matrix (links to /vram/[model]/[gpu]) */}
        <section className="space-y-4">
          <div>
            <h2 className="text-xl font-bold text-slate-900">
              {model.name} on Popular GPUs — Fit, Speed &amp; Cloud Cost
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              Click any GPU below for the full 4-quantization breakdown, max context length, and vLLM launch flags.
            </p>
          </div>
          <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-mono">
                  <th className="px-4 py-3 font-semibold">GPU</th>
                  <th className="px-4 py-3 font-semibold">AWQ 4-Bit</th>
                  <th className="px-4 py-3 font-semibold">FP8</th>
                  <th className="px-4 py-3 font-semibold">Est. Speed (4-bit)</th>
                  <th className="px-4 py-3 font-semibold">From $/hr (On-Demand)</th>
                  <th className="px-4 py-3 font-semibold text-right">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-mono">
                {gpuEvaluations.map(({ gpu, rows }) => {
                  const q4 = rows.find((r) => r.precision === "awq-4bit")!;
                  const fp8 = rows.find((r) => r.precision === "fp8")!;
                  return (
                    <tr key={gpu.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3 font-sans">
                        <Link
                          href={`/vram/${model.id}/${gpu.id}`}
                          className="font-semibold text-slate-900 hover:text-blue-600"
                        >
                          {gpu.name}
                        </Link>
                        <div className="text-[11px] text-slate-500">{gpu.memoryBandwidthTBps} TB/s • {gpu.cloudProvider}</div>
                      </td>
                      <td className="px-4 py-3">
                        {q4.minGpus ? (
                          <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 font-semibold">
                            {q4.minGpus}× GPU
                          </span>
                        ) : (
                          <span className="text-slate-400">N/A</span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        {fp8.minGpus ? (
                          <span className="px-2 py-0.5 rounded bg-blue-50 text-blue-700 font-semibold">
                            {fp8.minGpus}× GPU
                          </span>
                        ) : (
                          <span className="text-slate-400">&gt;8× GPU</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-slate-800">
                        {q4.estimatedTokPerSec > 0 ? `~${q4.estimatedTokPerSec} tok/s` : "—"}
                      </td>
                      <td className="px-4 py-3 text-slate-800">
                        {q4.hourlyOnDemand > 0 ? `$${q4.hourlyOnDemand.toFixed(2)}/hr` : "—"}
                      </td>
                      <td className="px-4 py-3 text-right font-sans">
                        <Link
                          href={`/vram/${model.id}/${gpu.id}`}
                          className="inline-flex items-center gap-1 text-blue-600 font-semibold hover:underline"
                        >
                          Full guide <ArrowRight className="h-3 w-3" />
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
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

        {/* Other Models */}
        <section className="pt-8 border-t border-slate-200 space-y-4">
          <h2 className="text-lg font-bold text-slate-900">Compare Other Open-Weight Models</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
            {otherModels.map((m) => (
              <Link
                key={m.id}
                href={`/vram/${m.id}`}
                className="p-3.5 rounded-xl bg-white border border-slate-200 hover:border-blue-300 transition-colors"
              >
                <div className="text-sm font-semibold text-slate-900">{m.shortName}</div>
                <div className="text-xs text-slate-500 font-mono mt-0.5">
                  {m.parametersB}B • {m.architecture}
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
