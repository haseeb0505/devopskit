import type { Metadata } from "next";
import ToolShell from "@/components/layout/ToolShell";
import Gpt4oVsClaudeSonnetCalculator from "@/components/tools/Gpt4oVsClaudeSonnetCalculator";
import { generateToolMetadata, generateStructuredData } from "@/lib/seo";

export const metadata: Metadata = generateToolMetadata(
  "GPT-4o vs Claude 3.7 Sonnet Cost Calculator",
  "Compare GPT-4o vs Claude 3.7 Sonnet API costs side-by-side factoring in input tokens, output rates, and Anthropic's 90% prompt caching discount.",
  "gpt-4o-vs-claude-3-7-sonnet-cost"
);

const faqs = [
  {
    question: "Is GPT-4o cheaper than Claude 3.7 Sonnet?",
    answer:
      "For standard short-context queries, GPT-4o is generally cheaper ($2.50/1M input and $10.00/1M output vs Claude's $3.00/1M input and $15.00/1M output). However, for high-context applications (like large system prompts or agent loops), Anthropic's 90% prompt caching discount ($0.30/1M) can make Claude 3.7 more cost-effective than GPT-4o ($1.25/1M cached).",
  },
  {
    question: "How does prompt caching differ between OpenAI and Anthropic?",
    answer:
      "OpenAI automatically applies a 50% discount to prompt tokens cached beyond 1,024 tokens without explicit headers. Anthropic requires setting explicit cache control breakpoints in the API request, but rewards you with a massive 90% discount on cached reads.",
  },
];

export default function Gpt4oVsClaudePage() {
  const structuredData = generateStructuredData(
    "GPT-4o vs Claude 3.7 Sonnet Cost Calculator",
    "Compare OpenAI GPT-4o and Anthropic Claude 3.7 Sonnet API prices across context windows, output volume, and prompt caching discounts.",
    "gpt-4o-vs-claude-3-7-sonnet-cost",
    faqs
  );

  return (
    <ToolShell
      slug="gpt-4o-vs-claude-3-7-sonnet-cost"
      title="GPT-4o vs Claude 3.7 Sonnet Cost Calculator"
      description="Compare API token expenses side-by-side between OpenAI's GPT-4o and Anthropic's Claude 3.7 Sonnet. Model input volume, output length, and evaluate the 90% caching discount crossover point."
      category="AI & LLM"
      categoryHref="/#ai-calculators"
      badge="Model Comparison 2026"
    >
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={structuredData}
      />

      <Gpt4oVsClaudeSonnetCalculator />

      <article className="mt-16 pt-12 border-t border-slate-200 text-slate-700 leading-relaxed space-y-8 text-sm">
        <div>
          <h2 className="text-xl font-bold text-slate-900 mb-3">
            Architectural Trade-offs: GPT-4o vs Claude 3.7 Sonnet
          </h2>
          <p className="mb-4">
            When choosing between flagship models for production workloads, raw uncached token pricing is only half the
            equation. On uncached requests, OpenAI&apos;s GPT-4o ($2.50/1M input, $10.00/1M output) undercuts
            Anthropic&apos;s Claude 3.7 Sonnet ($3.00/1M input, $15.00/1M output) by 17% on input and 33% on output.
          </p>
          <p>
            However, Anthropic&apos;s prompt caching structure flips the economics for context-heavy systems. If your
            application repeatedly sends a large, stable prefix—such as a 20,000-token codebase summary, API schema,
            policy manual, or multi-turn agent tool definitions—Claude&apos;s 90% cache read discount drops cached input
            cost to <strong>$0.30/1M tokens</strong>, compared to GPT-4o&apos;s 50% cached read rate of{" "}
            <strong>$1.25/1M tokens</strong>.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="p-5 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
            <h3 className="font-bold text-slate-900 text-sm">Where GPT-4o Wins on Cost</h3>
            <ul className="list-disc pl-4 space-y-1.5 text-xs text-slate-600">
              <li>Short-prompt, high-output generation (copywriting, long summaries, translation) where $10 vs $15/1M output dominates.</li>
              <li>Low-repetition or one-off requests where prompts change every call and cache hit rates stay below ~40%.</li>
              <li>Zero-effort automatic caching on prefixes &gt;1,024 tokens with no cache-write surcharge.</li>
            </ul>
          </div>
          <div className="p-5 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
            <h3 className="font-bold text-slate-900 text-sm">Where Claude 3.7 Sonnet Wins on Cost</h3>
            <ul className="list-disc pl-4 space-y-1.5 text-xs text-slate-600">
              <li>Multi-turn coding assistants and tool-calling agents that replay 10k–100k tokens of stable context per turn.</li>
              <li>High-frequency document Q&amp;A where cache hit rates exceed 70–85% within Anthropic&apos;s 5-minute TTL window.</li>
              <li>Input-heavy, short-output classification or review pipelines (e.g., 30k input tokens → 200 output tokens).</li>
            </ul>
          </div>
        </div>

        <div className="p-5 bg-white border border-slate-200 rounded-xl space-y-2">
          <h3 className="font-bold text-slate-900 text-base">Watch the Cache Write Surcharge &amp; Prefix Ordering</h3>
          <p className="text-xs text-slate-600 leading-relaxed">
            Anthropic charges a 25% write surcharge ($3.75/1M) on the first request that populates a 5-minute cache
            breakpoint. To keep your cache warm and avoid paying more than uncached pricing, always place static system
            instructions and tool schemas at the very beginning of the prompt and keep dynamic timestamps, user IDs, and
            retrieved RAG chunks at the end.
          </p>
        </div>

        <section className="space-y-4">
          <h2 className="text-xl font-bold text-slate-900">
            Worked Crossover Scenarios: 100,000 Monthly Requests
          </h2>
          <p>
            To illustrate where the cost crossover actually happens in production, here are three common application
            profiles modeled at <strong>100,000 requests/month</strong> using current public US-East API rate cards:
          </p>
          <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
            <table className="w-full text-left border-collapse text-xs">
              <thead className="bg-slate-50 border-b border-slate-200">
                <tr>
                  <th className="px-4 py-2.5 font-semibold text-slate-900 font-mono">Workload Profile</th>
                  <th className="px-4 py-2.5 font-semibold text-slate-900 font-mono">Tokens / Req (In → Out)</th>
                  <th className="px-4 py-2.5 font-semibold text-slate-900 font-mono">Cache Hit</th>
                  <th className="px-4 py-2.5 font-semibold text-slate-900 font-mono">GPT-4o / mo</th>
                  <th className="px-4 py-2.5 font-semibold text-slate-900 font-mono">Claude 3.7 / mo</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                <tr>
                  <td className="px-4 py-2.5 font-semibold text-slate-900">Content Generator</td>
                  <td className="px-4 py-2.5 font-mono">1,500 → 1,200</td>
                  <td className="px-4 py-2.5 font-mono">0%</td>
                  <td className="px-4 py-2.5 font-mono text-emerald-700 font-semibold">$1,575</td>
                  <td className="px-4 py-2.5 font-mono">$2,250</td>
                </tr>
                <tr>
                  <td className="px-4 py-2.5 font-semibold text-slate-900">RAG Support Copilot</td>
                  <td className="px-4 py-2.5 font-mono">12,000 → 400</td>
                  <td className="px-4 py-2.5 font-mono">80%</td>
                  <td className="px-4 py-2.5 font-mono">$2,200</td>
                  <td className="px-4 py-2.5 font-mono text-emerald-700 font-semibold">$1,608</td>
                </tr>
                <tr>
                  <td className="px-4 py-2.5 font-semibold text-slate-900">Codebase Review Agent</td>
                  <td className="px-4 py-2.5 font-mono">40,000 → 600</td>
                  <td className="px-4 py-2.5 font-mono">90%</td>
                  <td className="px-4 py-2.5 font-mono">$6,100</td>
                  <td className="px-4 py-2.5 font-mono text-emerald-700 font-semibold">$3,180</td>
                </tr>
              </tbody>
            </table>
          </div>
          <p>
            Notice how strongly the input-to-output ratio drives the decision: whenever cached input exceeds output by
            roughly <strong>15:1 or more</strong> and your cache hit rate stays above 75%, Claude 3.7 Sonnet&apos;s
            $0.30/1M cached read rate outweighs its higher $15/1M output price—cutting total monthly spend by 25–48%
            compared to GPT-4o.
          </p>
        </section>

        <section className="space-y-4">
          <h2 className="text-xl font-bold text-slate-900">Frequently Asked Questions</h2>
          <div className="space-y-3">
            {faqs.map((faq) => (
              <div key={faq.question} className="p-4 rounded-xl bg-slate-50 border border-slate-200/80">
                <h3 className="font-semibold text-slate-900 text-sm mb-1.5">{faq.question}</h3>
                <p className="text-xs text-slate-600 leading-relaxed">{faq.answer}</p>
              </div>
            ))}
          </div>
        </section>
      </article>
    </ToolShell>
  );
}
