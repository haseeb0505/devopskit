import type { Metadata } from "next";
import Link from "next/link";
import ToolShell from "@/components/layout/ToolShell";
import PromptCachingCalculator from "@/components/tools/PromptCachingCalculator";
import { generateToolMetadata, generateStructuredData } from "@/lib/seo";

export const metadata: Metadata = generateToolMetadata(
  "Prompt Caching Cost Calculator (2026): Claude & GPT",
  "Calculate exact prompt caching savings, cache write breakeven, TTL behavior, and monthly ROI across Anthropic Claude, OpenAI GPT-4.1/4o, Gemini 2.5, and DeepSeek.",
  "prompt-caching-calculator"
);

const faqs = [
  {
    question: "How does prompt caching save money?",
    answer:
      "When you send repetitive prompt prefixes (like system instructions, tool schemas, or long documents), providers keep the computed KV cache in GPU memory. Follow-up requests with the exact same prefix skip prefill computation and are billed at a 50% to 90% input token discount.",
  },
  {
    question: "Which provider has the biggest prompt caching discount?",
    answer:
      "Anthropic Claude (90% off cached reads), Google Gemini 2.5 implicit/explicit caching (75–90% off), and OpenAI GPT-4.1 / o3 / o4-mini (75% off) offer the steepest read discounts. DeepSeek V3/R1 also discounts cached hits by ~75% automatically with no write fee.",
  },
  {
    question: "Does prompt caching charge a write fee?",
    answer:
      "It depends on the provider. OpenAI and DeepSeek apply prompt caching automatically with 0% write surcharge. Anthropic charges a 25% write surcharge (1.25× input price) for its 5-minute TTL cache (or 2× for 1-hour extended TTL), which pays for itself on the very first cache hit.",
  },
  {
    question: "How long does a cached prompt stay warm (TTL)?",
    answer:
      "Anthropic caches live for 5 minutes by default (refreshed on each hit) with an optional 1-hour TTL. OpenAI keeps cached prefixes in memory for 5–10 minutes of inactivity (up to 1 hour off-peak). Gemini explicit context caches have a configurable TTL (default 1 hour) billed per hour of storage.",
  },
  {
    question: "What minimum token count is required for prompt caching?",
    answer:
      "OpenAI caches prompts over 1,024 tokens automatically in 128-token increments. Anthropic requires 1,024 tokens for Claude Sonnet/Opus models (2,048 for Haiku). Gemini 2.5 implicit caching triggers automatically at 1,024–2,048 tokens depending on the model.",
  },
  {
    question: "What happens if a single character in the prefix changes?",
    answer:
      "Prompt caching relies on exact sequential prefix matching. Injecting a dynamic timestamp, request ID, or user name near the top of the prompt invalidates every token after it and forces a full-price cache miss.",
  },
];

export default function PromptCachingPage() {
  const structuredData = generateStructuredData(
    "Prompt Caching Cost Calculator",
    "Calculate prompt caching savings and return on investment for foundation model architectures.",
    "prompt-caching-calculator",
    faqs
  );

  return (
    <ToolShell
      slug="prompt-caching-calculator"
      title="Prompt Caching Cost Calculator"
      description="Evaluate financial savings from prompt caching across OpenAI, Anthropic, and Google Gemini. Model cache hit rate, token volume, and net monthly ROI."
      category="AI & LLM"
      categoryHref="/#ai-calculators"
      badge="Cache ROI Engine"
    >
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={structuredData}
      />

      <PromptCachingCalculator />

      {/* Authoritative Technical Guide & Princeton GEO Benchmark Table */}
      <article className="mt-16 pt-12 border-t border-slate-200 text-slate-700 leading-relaxed space-y-8 text-sm">
        {/* Static HTML Table for Zero-JS AI Bot Extraction (PerplexityBot / GPTBot / ClaudeBot) */}
        <div className="bg-slate-50 border border-slate-200 rounded-xl p-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 mb-4 border-b border-slate-200">
            <div>
              <h3 className="font-bold text-slate-900 text-base">
                Verified Prompt Caching Pricing Matrix & Discounts (2026)
              </h3>
              <p className="text-xs text-slate-500">
                Data verified against official documentation from OpenAI, Anthropic, and Google Cloud.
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
                  <th className="py-2 pr-3">Model</th>
                  <th className="py-2 px-3">Standard Input</th>
                  <th className="py-2 px-3">Cache Write</th>
                  <th className="py-2 px-3">Cached Read</th>
                  <th className="py-2 px-3">Read Discount</th>
                  <th className="py-2 px-3">Min Tokens</th>
                  <th className="py-2 pl-3">TTL</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-slate-600 font-mono">
                <tr>
                  <td className="py-2.5 pr-3 font-sans font-medium text-slate-900">Claude Sonnet 4 / 3.7</td>
                  <td className="py-2.5 px-3">$3.00 / 1M</td>
                  <td className="py-2.5 px-3">$3.75 (1.25×)</td>
                  <td className="py-2.5 px-3 font-semibold text-emerald-700">$0.30 / 1M</td>
                  <td className="py-2.5 px-3 text-emerald-600 font-bold">90% off</td>
                  <td className="py-2.5 px-3">1,024</td>
                  <td className="py-2.5 pl-3 font-sans">5 min (or 1 hr @ 2×)</td>
                </tr>
                <tr>
                  <td className="py-2.5 pr-3 font-sans font-medium text-slate-900">Claude 3.5 Haiku</td>
                  <td className="py-2.5 px-3">$0.80 / 1M</td>
                  <td className="py-2.5 px-3">$1.00 (1.25×)</td>
                  <td className="py-2.5 px-3 font-semibold text-emerald-700">$0.08 / 1M</td>
                  <td className="py-2.5 px-3 text-emerald-600 font-bold">90% off</td>
                  <td className="py-2.5 px-3">2,048</td>
                  <td className="py-2.5 pl-3 font-sans">5 min (or 1 hr @ 2×)</td>
                </tr>
                <tr>
                  <td className="py-2.5 pr-3 font-sans font-medium text-slate-900">OpenAI GPT-4.1 / o3</td>
                  <td className="py-2.5 px-3">$2.00 / 1M</td>
                  <td className="py-2.5 px-3">$2.00 (0% fee)</td>
                  <td className="py-2.5 px-3 font-semibold text-emerald-700">$0.50 / 1M</td>
                  <td className="py-2.5 px-3 text-emerald-600 font-bold">75% off</td>
                  <td className="py-2.5 px-3">1,024</td>
                  <td className="py-2.5 pl-3 font-sans">5–10 min (auto)</td>
                </tr>
                <tr>
                  <td className="py-2.5 pr-3 font-sans font-medium text-slate-900">OpenAI GPT-4o</td>
                  <td className="py-2.5 px-3">$2.50 / 1M</td>
                  <td className="py-2.5 px-3">$2.50 (0% fee)</td>
                  <td className="py-2.5 px-3 font-semibold text-emerald-700">$1.25 / 1M</td>
                  <td className="py-2.5 px-3 text-emerald-600 font-bold">50% off</td>
                  <td className="py-2.5 px-3">1,024</td>
                  <td className="py-2.5 pl-3 font-sans">5–10 min (auto)</td>
                </tr>
                <tr>
                  <td className="py-2.5 pr-3 font-sans font-medium text-slate-900">Gemini 2.5 Flash</td>
                  <td className="py-2.5 px-3">$0.30 / 1M</td>
                  <td className="py-2.5 px-3">$0.30 (implicit)</td>
                  <td className="py-2.5 px-3 font-semibold text-emerald-700">$0.03 / 1M</td>
                  <td className="py-2.5 px-3 text-emerald-600 font-bold">90% off</td>
                  <td className="py-2.5 px-3">1,024</td>
                  <td className="py-2.5 pl-3 font-sans">Auto / custom TTL</td>
                </tr>
                <tr>
                  <td className="py-2.5 pr-3 font-sans font-medium text-slate-900">Gemini 2.5 Pro</td>
                  <td className="py-2.5 px-3">$1.25 / 1M</td>
                  <td className="py-2.5 px-3">$1.25 (implicit)</td>
                  <td className="py-2.5 px-3 font-semibold text-emerald-700">$0.3125 / 1M</td>
                  <td className="py-2.5 px-3 text-emerald-600 font-bold">75% off</td>
                  <td className="py-2.5 px-3">2,048</td>
                  <td className="py-2.5 pl-3 font-sans">Auto / custom TTL</td>
                </tr>
                <tr>
                  <td className="py-2.5 pr-3 font-sans font-medium text-slate-900">DeepSeek V3 / R1</td>
                  <td className="py-2.5 px-3">$0.27 / $0.55</td>
                  <td className="py-2.5 px-3">0% fee (auto)</td>
                  <td className="py-2.5 px-3 font-semibold text-emerald-700">$0.07 / $0.14</td>
                  <td className="py-2.5 px-3 text-emerald-600 font-bold">~75% off</td>
                  <td className="py-2.5 px-3">64</td>
                  <td className="py-2.5 pl-3 font-sans">Automatic (disk KV)</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <div>
          <h2 className="text-2xl font-bold text-slate-900 mb-3">
            The Mechanics of LLM Prompt Caching
          </h2>
          <p>
            In traditional transformer inference, every token in a request
            requires computing Key-Value (KV) attention matrices across all
            previous tokens. When applications send large system instructions,
            API schemas, or reference documents on every turn, the LLM cluster is
            forced to re-compute identical attention weights repeatedly.
          </p>
          <p className="mt-3">
            Prompt caching allows foundation model providers to store the
            pre-computed KV cache directly in high-bandwidth GPU memory (HBM).
            When a new API call begins with the exact same prefix tokens, the
            inference engine resumes execution from the cached state, bypassing
            quadratic attention computation and slashing latency by up to 80%.
          </p>
        </div>

        <div>
          <h3 className="text-xl font-bold text-slate-900 mb-3">
            Architectural Rules for Maximizing Cache Hit Rates
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 my-4">
            <div className="p-5 rounded-xl border border-slate-200 bg-white shadow-sm">
              <h4 className="font-semibold text-slate-900 text-base mb-1">
                Static Prefix Ordering
              </h4>
              <p className="text-xs text-slate-600">
                Always place completely static content (system instructions,
                tool schemas, few-shot examples) at the top of the context
                window. Dynamic values (current timestamp, user question) must
                always be placed at the very end.
              </p>
            </div>
            <div className="p-5 rounded-xl border border-slate-200 bg-white shadow-sm">
              <h4 className="font-semibold text-slate-900 text-base mb-1">
                Mind the Minimum Thresholds
              </h4>
              <p className="text-xs text-slate-600">
                Most providers do not cache short prompts. OpenAI and Anthropic
                both require a minimum of 1,024 prefix tokens. If your system
                prompt is only 400 tokens, you will pay full price unless you
                combine it with reference context.
              </p>
            </div>
          </div>
        </div>

        <div className="space-y-3">
          <h3 className="text-xl font-bold text-slate-900">
            When Does Prompt Caching Break Even?
          </h3>
          <p>
            On providers with automatic caching and zero write surcharge (OpenAI, DeepSeek, Gemini implicit), every
            single cache hit is pure savings — your breakeven hit rate is effectively <strong>&gt;0%</strong>.
          </p>
          <p>
            On Anthropic&apos;s explicit caching (1.25× write fee, 0.10× read fee), writing a prefix costs +25% extra
            while each read saves 90%. That means a single cache read within the 5-minute TTL already nets a 65%
            discount, and any workload with a cache hit rate above <strong>~22%</strong> comes out ahead. For
            multi-turn coding or support agents where system prompts and tool definitions repeat every turn, see how
            caching impacts loop spend in our{" "}
            <Link
              href="/tools/ai-agent-cost-estimator"
              className="text-blue-600 hover:underline font-medium"
            >
              AI Agent Cost Estimator
            </Link>{" "}
            or compare providers side-by-side in{" "}
            <Link
              href="/tools/gpt-4o-vs-claude-3-7-sonnet-cost"
              className="text-blue-600 hover:underline font-medium"
            >
              GPT-4o vs Claude 3.7 Sonnet
            </Link>
            .
          </p>
        </div>

        <div>
          <h3 className="text-xl font-bold text-slate-900 mb-3">
            Frequently Asked Questions
          </h3>
          <div className="space-y-4">
            {faqs.map((faq, i) => (
              <div
                key={i}
                className="bg-slate-50 border border-slate-200/80 rounded-xl p-4"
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

        <div className="pt-4 border-t border-slate-200 text-xs text-slate-500">
          <strong className="text-slate-700">Official Prompt Caching Documentation:</strong>{" "}
          <a
            href="https://docs.anthropic.com/en/docs/build-with-claude/prompt-caching"
            target="_blank"
            rel="noopener noreferrer"
            className="text-blue-600 hover:underline"
          >
            Anthropic Prompt Caching
          </a>{" "}
          &middot;{" "}
          <a
            href="https://platform.openai.com/docs/guides/prompt-caching"
            target="_blank"
            rel="noopener noreferrer"
            className="text-blue-600 hover:underline"
          >
            OpenAI Prompt Caching
          </a>{" "}
          &middot;{" "}
          <a
            href="https://ai.google.dev/gemini-api/docs/caching"
            target="_blank"
            rel="noopener noreferrer"
            className="text-blue-600 hover:underline"
          >
            Google Gemini Context Caching
          </a>
        </div>
      </article>
    </ToolShell>
  );
}
