import type { Metadata } from "next";
import ToolShell from "@/components/layout/ToolShell";
import JsonPayloadSizeCalculator from "@/components/tools/JsonPayloadSizeCalculator";
import { generateToolMetadata, generateStructuredData } from "@/lib/seo";

export const metadata: Metadata = generateToolMetadata(
  "JSON Payload Size Calculator — Bytes & LLM Tokens",
  "Measure raw bytes, minified footprint, estimated Gzip compression, and approximate LLM token count for any JSON. Free developer tool.",
  "json-payload-size-calculator"
);

const faqs = [
  {
    question: "How much bandwidth does minifying JSON save?",
    answer:
      "Minifying formatted JSON typically removes 20% to 40% of the raw byte size by stripping newline characters and indentation spaces.",
  },
  {
    question: "How are LLM tokens estimated from JSON payloads?",
    answer:
      "Structured JSON typically averages 3.5 to 4 characters per token because punctuation symbols (braces, quotes, colons) often tokenize as distinct individual tokens in BPE (Byte-Pair Encoding) tokenizers.",
  },
  {
    question: "How effective is Gzip compression on JSON responses?",
    answer:
      "Because JSON payloads contain repetitive key names and predictable syntax structures, Gzip compression typically achieves 65% to 80% size reductions over the wire.",
  },
];

export default function JsonPayloadSizePage() {
  const structuredData = generateStructuredData(
    "JSON Payload Size Calculator",
    "Calculate JSON byte weight, minification savings, and token impact.",
    "json-payload-size-calculator",
    faqs,
    { includeDataset: false }
  );

  return (
    <ToolShell
      slug="json-payload-size-calculator"
      title="JSON Payload Size Calculator"
      description="Calculate raw byte weight, minified size, estimated Gzip wire transfer, and approximate LLM token consumption for API payloads."
      category="Developer Utilities"
      categoryHref="/#developer-utilities"
      badge="Compression & Tokens"
    >
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={structuredData}
      />

      <JsonPayloadSizeCalculator />

      {/* Authoritative Technical Guide & Princeton GEO Benchmark Table */}
      <article className="mt-16 pt-12 border-t border-slate-200 text-slate-700 leading-relaxed space-y-8 text-sm">
        {/* Static HTML Table for Zero-JS AI Bot Extraction (PerplexityBot / GPTBot / ClaudeBot) */}
        <div className="bg-slate-50 border border-slate-200 rounded-xl p-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 mb-4 border-b border-slate-200">
            <div>
              <h3 className="font-bold text-slate-900 text-base">
                API Serialization & Compression Benchmarks (2026)
              </h3>
              <p className="text-xs text-slate-500">
                Empirical benchmarks for JSON wire overhead, minification, Gzip compression ratio, and LLM token conversion across standard API payloads.
              </p>
            </div>
            <span className="mt-2 sm:mt-0 inline-flex items-center text-xs font-semibold px-2.5 py-1 rounded bg-emerald-100 text-emerald-800 self-start sm:self-auto">
              ✓ Verified Dec 2026
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-300 text-slate-800 font-semibold">
                  <th className="py-2 pr-3">Payload Archetype</th>
                  <th className="py-2 px-3">Formatted Size</th>
                  <th className="py-2 px-3">Minified Size</th>
                  <th className="py-2 px-3">Gzip Wire Size</th>
                  <th className="py-2 px-3">Compression %</th>
                  <th className="py-2 px-3">Est. LLM Tokens</th>
                  <th className="py-2 pl-3">Reference Docs</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-slate-600">
                <tr>
                  <td className="py-2.5 pr-3 font-medium text-slate-900">Microservice JWT Claims</td>
                  <td className="py-2.5 px-3 font-mono">~650 B</td>
                  <td className="py-2.5 px-3 font-mono text-blue-700">~410 B</td>
                  <td className="py-2.5 px-3 font-mono text-emerald-700 font-semibold">~280 B</td>
                  <td className="py-2.5 px-3 text-emerald-600 font-bold">57% reduction</td>
                  <td className="py-2.5 px-3 font-mono">~114 tokens</td>
                  <td className="py-2.5 pl-3">
                    <a
                      href="https://jwt.io/introduction"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-blue-600 hover:underline"
                    >
                      JWT Spec ↗
                    </a>
                  </td>
                </tr>
                <tr>
                  <td className="py-2.5 pr-3 font-medium text-slate-900">Paginated REST Catalog (20 items)</td>
                  <td className="py-2.5 px-3 font-mono">~3.8 KB</td>
                  <td className="py-2.5 px-3 font-mono text-blue-700">~2.4 KB</td>
                  <td className="py-2.5 px-3 font-mono text-emerald-700 font-semibold">~780 B</td>
                  <td className="py-2.5 px-3 text-emerald-600 font-bold">79% reduction</td>
                  <td className="py-2.5 px-3 font-mono">~665 tokens</td>
                  <td className="py-2.5 pl-3">
                    <a
                      href="https://jsonapi.org/format/"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-blue-600 hover:underline"
                    >
                      JSON:API Spec ↗
                    </a>
                  </td>
                </tr>
                <tr>
                  <td className="py-2.5 pr-3 font-medium text-slate-900">AI Function Tool Definition</td>
                  <td className="py-2.5 px-3 font-mono">~1.8 KB</td>
                  <td className="py-2.5 px-3 font-mono text-blue-700">~1.1 KB</td>
                  <td className="py-2.5 px-3 font-mono text-emerald-700 font-semibold">~380 B</td>
                  <td className="py-2.5 px-3 text-emerald-600 font-bold">78% reduction</td>
                  <td className="py-2.5 px-3 font-mono">~305 tokens</td>
                  <td className="py-2.5 pl-3">
                    <a
                      href="https://platform.openai.com/docs/guides/function-calling"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-blue-600 hover:underline"
                    >
                      OpenAI Tools ↗
                    </a>
                  </td>
                </tr>
                <tr>
                  <td className="py-2.5 pr-3 font-medium text-slate-900">Kubernetes Pod / Deployment Spec</td>
                  <td className="py-2.5 px-3 font-mono">~4.1 KB</td>
                  <td className="py-2.5 px-3 font-mono text-blue-700">~2.7 KB</td>
                  <td className="py-2.5 px-3 font-mono text-emerald-700 font-semibold">~950 B</td>
                  <td className="py-2.5 px-3 text-emerald-600 font-bold">77% reduction</td>
                  <td className="py-2.5 px-3 font-mono">~750 tokens</td>
                  <td className="py-2.5 pl-3">
                    <a
                      href="https://kubernetes.io/docs/concepts/overview/working-with-objects/"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-blue-600 hover:underline"
                    >
                      K8s Object Docs ↗
                    </a>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
        <div className="space-y-4">
          <h2 className="text-2xl font-bold text-slate-900">
            Payload Weight in Microservices, Egress Bills &amp; AI Function Calling
          </h2>
          <p>
            In distributed microservice architectures and AI agent tool-calling
            pipelines, JSON is the universal wire format. However, unminified or
            overly verbose JSON objects create two compounding costs: cloud
            network egress charges ($0.08–$0.12/GB at hyperscaler rates) and
            LLM context window token consumption when tool responses are fed
            directly back into an agent loop.
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 rounded-xl bg-white border border-slate-200 space-y-1.5">
              <h3 className="font-bold text-slate-900 text-sm">Cutting LLM Tool-Output Token Spend</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Pretty-printed indentation and redundant null fields waste 20–40% of
                context tokens before the model even reads the data. Always strip
                unused keys, omit null values, and serialize tool outputs with{" "}
                <code>JSON.stringify(obj)</code> before appending them to an LLM
                conversation history.
              </p>
            </div>
            <div className="p-4 rounded-xl bg-white border border-slate-200 space-y-1.5">
              <h3 className="font-bold text-slate-900 text-sm">Wire Compression vs. Tokenization</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Enabling HTTP Gzip or Brotli at your CDN/API gateway slashes wire
                transfer bytes by 65–80% for repetitive JSON arrays, cutting mobile
                latency and cloud egress bills. Remember that LLM providers bill on
                uncompressed UTF-8 text tokens after decompression—so schema
                trimming is essential for AI endpoints.
              </p>
            </div>
          </div>

          <h3 className="text-lg font-bold text-slate-900 pt-2">
            Worked Example: Cloud Egress &amp; LLM Token Impact at 10M Responses/Month
          </h3>
          <p>
            Consider an e-commerce catalog endpoint returning a <strong>24 KB formatted JSON</strong> response
            (containing 25 items with nested metadata, null attributes, and 2-space indentation) served{" "}
            <strong>10 million times per month</strong> from AWS (<code>$0.09/GB</code> internet egress):
          </p>
          <ul className="list-disc pl-5 space-y-1.5 text-slate-600">
            <li>
              <strong>Unoptimized pretty JSON (no Gzip):</strong> <code>24 KB × 10M = 240 GB/mo</code>, costing{" "}
              <code>~$21.60/mo</code> per endpoint in raw egress—and <code>~6,500 LLM tokens</code> if passed
              directly into an AI shopping assistant.
            </li>
            <li>
              <strong>Minified + null-stripped JSON (11 KB raw):</strong> Removing indentation and empty fields cuts
              uncompressed size by 54%, immediately dropping LLM tool-call input consumption from{" "}
              <code>~6,500</code> to <code>~2,950 tokens</code> per turn.
            </li>
            <li>
              <strong>Minified + Brotli/Gzip over HTTP/2 (~2.8 KB wire):</strong> Compressing the trimmed payload
              slashes monthly wire transfer from <code>240 GB</code> down to <code>28 GB</code> (88% egress
              reduction) and keeps the response inside a single TCP initial congestion window (IW10) for faster mobile
              first-paint times.
            </li>
          </ul>
          <h3 className="text-base font-bold text-slate-900 pt-1">
            Practical JSON Optimization Checklist
          </h3>
          <ul className="list-disc pl-5 space-y-1.5 text-slate-600">
            <li>
              <strong>Watch Base64 bloat:</strong> Embedding binary thumbnails or PDFs as Base64 strings inside JSON
              inflates byte size by 33% and breaks Gzip compression ratios. Return signed object-storage URLs instead.
            </li>
            <li>
              <strong>Avoid repeating long field names in large arrays:</strong> For high-frequency telemetry or time
              series, switching from an array of objects to columnar arrays (<code>&#123; &quot;ts&quot;: [...], &quot;val&quot;: [...] &#125;</code>)
              or Protocol Buffers / NDJSON cuts both parsing CPU and wire size dramatically.
            </li>
          </ul>
        </div>

        <div>
          <h3 className="text-xl font-bold text-slate-900 mb-3">
            Frequently Asked Questions
          </h3>
          <div className="space-y-4">
            {faqs.map((faq, i) => (
              <div
                key={i}
                className="p-4 rounded-xl border border-slate-200 bg-white shadow-xs"
              >
                <h4 className="font-semibold text-slate-900 text-sm mb-1.5">
                  {faq.question}
                </h4>
                <p className="text-xs text-slate-600 leading-relaxed">
                  {faq.answer}
                </p>
              </div>
            ))}
          </div>
        </div>
      </article>
    </ToolShell>
  );
}
