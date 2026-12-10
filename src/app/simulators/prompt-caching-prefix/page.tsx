import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight, Sparkles } from "lucide-react";
import PromptCachingSimulator from "@/components/simulators/PromptCachingSimulator";
import EmbedButton from "@/components/tools/EmbedButton";
import { siteConfig } from "@/config/site";
import { generatePageMetadata } from "@/lib/seo";

const url = `${siteConfig.url}/simulators/prompt-caching-prefix`;

export const metadata: Metadata = generatePageMetadata(
  "LLM Prompt Caching & Prefix Bust Simulator",
  "Simulate Claude 3.7, GPT-4o, and Gemini 2.5 Pro prompt caching hit rates, TTL expiry, and how a dynamic timestamp at token 0 busts your prefix cache.",
  "/simulators/prompt-caching-prefix"
);

const faqs = [
  {
    question: "Why does putting a timestamp at the top of a system prompt break prompt caching?",
    answer:
      "LLM prompt caching hashes the exact token prefix from position 0. If even a single dynamic token (like a timestamp, request ID, or user name) appears before your static system instructions or tool schemas, the prefix hash changes on every call — resulting in a 0% cache hit rate and paying Claude's +25% cache-write surcharge on every request.",
  },
  {
    question: "When does prompt caching lose money instead of saving money?",
    answer:
      "On providers with a cache-write surcharge (such as Claude's +25% write premium), if your traffic rate is slower than the 5-minute TTL window or you invalidate the prefix frequently, each write never gets enough reads to break even. Aim for at least 1 cache read per write within the TTL window.",
  },
];

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebApplication",
      name: "LLM Prompt Caching & Prefix Invalidation Simulator",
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
        { "@type": "ListItem", position: 3, name: "Prompt Caching & Prefix Invalidation", item: url },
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

export default function PromptCachingSimulatorPage() {
  return (
    <div className="bg-slate-50 min-h-screen py-8 sm:py-12">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
        <nav className="flex items-center gap-2 text-xs text-slate-500 font-mono">
          <Link href="/" className="hover:text-blue-600">Home</Link>
          <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
          <Link href="/simulators" className="hover:text-blue-600">Simulators</Link>
          <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
          <span className="text-slate-800 font-medium">Prompt Caching &amp; Prefix Invalidation</span>
        </nav>

        <header className="border-b border-slate-200 pb-6 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 font-semibold">
                Interactive Simulator
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 font-semibold inline-flex items-center gap-1">
                <Sparkles className="h-3 w-3" /> Live $/1M Input &amp; TTFT
              </span>
            </div>
            <EmbedButton slug="prompt-caching-prefix" />
          </div>
          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-slate-900 tracking-tight">
            LLM Prompt Caching &amp; Prefix Invalidation Simulator
          </h1>
          <p className="text-base text-slate-600 max-w-3xl leading-relaxed">
            Watch KV prefix caches warm up, expire on TTL, and instantly bust when a dynamic timestamp slips to the
            top of your prompt — with live monthly cost and TTFT telemetry across Claude 3.7, GPT-4o, and Gemini 2.5 Pro.
          </p>
        </header>

        <PromptCachingSimulator />

        <article className="pt-12 border-t border-slate-200 text-slate-700 leading-relaxed space-y-8 text-sm max-w-4xl">
          <section className="space-y-4">
            <h2 className="text-xl font-bold text-slate-900">
              Engineering Prompts for 85%+ KV Prefix Cache Hit Rates
            </h2>
            <p>
              Prompt caching works by persisting prefill KV tensors on the inference provider&apos;s GPU cluster keyed
              by the exact sequence of tokens from index 0 up to your cache breakpoint. When a subsequent request shares
              that exact prefix within the TTL window, the model skips prefill computation—cutting both input token
              cost (50–90%) and Time-To-First-Token (TTFT) latency by up to 80% on long prompts.
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-4 rounded-xl bg-white border border-slate-200 space-y-1.5">
                <h3 className="font-bold text-slate-900 text-sm">Canonical Stable-First Ordering</h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Always structure prompts in strictly decreasing order of stability: (1) static tool definitions and
                  JSON schemas, (2) immutable system instructions and few-shot examples, (3) shared document/codebase
                  context, and finally (4) per-request variables like user IDs, timestamps, and the latest message.
                </p>
              </div>
              <div className="p-4 rounded-xl bg-white border border-slate-200 space-y-1.5">
                <h3 className="font-bold text-slate-900 text-sm">Watch Write Surcharges &amp; TTL Expiry</h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Anthropic charges a +25% cache-write surcharge on 5-minute ephemeral caches, while OpenAI caches
                  automatically above 1,024 tokens with no write fee. If your request interval exceeds the TTL or a
                  dynamic token busts the prefix, write surcharges can make cached calls cost more than uncached calls.
                </p>
              </div>
            </div>
          </section>

          <section className="space-y-4">
            <h2 className="text-xl font-bold text-slate-900">
              Provider Prefix Caching Mechanics &amp; Break-Even Math
            </h2>
            <p>
              Each major inference provider implements KV prefix caching with different minimum token thresholds,
              write multipliers, and eviction windows. Choosing the right cache breakpoint placement requires
              comparing the write overhead against expected read volume inside a single TTL window:
            </p>
            <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
              <table className="w-full text-left border-collapse text-xs">
                <thead className="bg-slate-50 border-b border-slate-200">
                  <tr>
                    <th className="px-4 py-2.5 font-semibold text-slate-900 font-mono">Provider / Model</th>
                    <th className="px-4 py-2.5 font-semibold text-slate-900 font-mono">Min Prefix</th>
                    <th className="px-4 py-2.5 font-semibold text-slate-900 font-mono">Write Fee</th>
                    <th className="px-4 py-2.5 font-semibold text-slate-900 font-mono">Read Discount</th>
                    <th className="px-4 py-2.5 font-semibold text-slate-900 font-mono">Default TTL</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  <tr>
                    <td className="px-4 py-2.5 font-semibold text-slate-900">Anthropic Claude 3.7 Sonnet</td>
                    <td className="px-4 py-2.5 font-mono">1,024 tokens</td>
                    <td className="px-4 py-2.5 font-mono">1.25× (+25%)</td>
                    <td className="px-4 py-2.5 font-mono">90% off (0.10×)</td>
                    <td className="px-4 py-2.5 font-mono">5 min (refreshed on hit)</td>
                  </tr>
                  <tr>
                    <td className="px-4 py-2.5 font-semibold text-slate-900">OpenAI GPT-4o / o3</td>
                    <td className="px-4 py-2.5 font-mono">1,024 tokens</td>
                    <td className="px-4 py-2.5 font-mono">1.00× (free)</td>
                    <td className="px-4 py-2.5 font-mono">50% off (0.50×)</td>
                    <td className="px-4 py-2.5 font-mono">5–10 min (up to 1 hr)</td>
                  </tr>
                  <tr>
                    <td className="px-4 py-2.5 font-semibold text-slate-900">Google Gemini 2.5 Pro</td>
                    <td className="px-4 py-2.5 font-mono">2,048 tokens</td>
                    <td className="px-4 py-2.5 font-mono">Storage/hr or implicit</td>
                    <td className="px-4 py-2.5 font-mono">75% off (0.25×)</td>
                    <td className="px-4 py-2.5 font-mono">Configurable (explicit)</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <p>
              <strong>Worked Example:</strong> Suppose an agentic coding assistant sends a 16,000-token prefix
              (system instructions, 24 MCP tool schemas, and repo architecture summary) to Claude 3.7 Sonnet
              ($3.00/1M base input) at 60 requests per hour (1 request/minute). Without caching, those 16,000 tokens
              cost <code>$0.048</code> per call, or <code>$2.88/hr</code>. With a properly stabilized prefix, the
              first call writes at <code>1.25×</code> (<code>$0.060</code>), and the next 59 calls hit the refreshed
              5-minute cache at <code>0.10×</code> (<code>$0.0048</code> each), totaling <code>$0.343/hr</code>—an
              <strong> 88.1% cost reduction</strong>. If a middleware accidentally injects{" "}
              <code>Current time: 2026-12-10T14:22:01Z</code> at token 0, all 60 calls miss and pay the write
              surcharge, pushing the hourly bill to <code>$3.60/hr</code> (+25% <em>worse</em> than uncached).
            </p>
            <h3 className="text-base font-bold text-slate-900 pt-1">
              Common Production Cache-Busting Pitfalls
            </h3>
            <ul className="list-disc pl-5 space-y-1.5 text-slate-600">
              <li>
                <strong>Non-deterministic JSON key ordering:</strong> Serializing tool definitions or retrieved
                documents from an unordered map/dict changes token boundaries between workers. Sort keys canonically
                before building the prompt payload.
              </li>
              <li>
                <strong>Dynamic RAG injection before static instructions:</strong> Always place retrieved vector
                chunks <em>after</em> your cached system prompt and tool definitions unless the document corpus itself
                is shared across many turns.
              </li>
              <li>
                <strong>Multi-tenant cache thrashing:</strong> Embedding per-user profile fields inside the global
                system prompt splits your cache across thousands of cold tenant keys. Move user-specific metadata into
                the final user message block.
              </li>
            </ul>
          </section>

          <section className="p-5 rounded-2xl bg-white border border-slate-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <h2 className="font-bold text-slate-900 text-base">Need exact multi-model break-even math?</h2>
              <p className="text-xs text-slate-600 mt-0.5">
                Compare 7 LLM providers side-by-side with exact write surcharges, TTLs, and CSV export.
              </p>
            </div>
            <Link
              href="/tools/prompt-caching-calculator"
              className="px-3.5 py-2 rounded-lg bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 shrink-0"
            >
              Open Prompt Caching Calculator
            </Link>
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
