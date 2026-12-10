import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight, Zap } from "lucide-react";
import ServerlessConcurrencySimulator from "@/components/simulators/ServerlessConcurrencySimulator";
import EmbedButton from "@/components/tools/EmbedButton";
import { siteConfig } from "@/config/site";

const url = `${siteConfig.url}/simulators/serverless-concurrency`;

export const metadata: Metadata = {
  title: "Serverless Concurrency: Lambda vs Cloud Run",
  description:
    "Watch AWS Lambda 1:1 execution environments and cold starts race Google Cloud Run multi-request containers under live traffic spikes — with real-time monthly cost comparison.",
  alternates: { canonical: url },
};

const faqs = [
  {
    question: "Why does AWS Lambda have more cold starts during traffic spikes than Cloud Run?",
    answer:
      "AWS Lambda executes at most 1 request per execution environment. A sudden burst of 50 concurrent requests forces AWS to initialize up to 50 separate microVMs. Google Cloud Run multiplexes up to 1,000 concurrent requests onto a single warm container, absorbing most bursts without spinning up new instances.",
  },
  {
    question: "When is AWS Lambda cheaper than Google Cloud Run?",
    answer:
      "Lambda is typically cheaper for sparse, event-driven workloads (webhooks, cron jobs, S3/SQS triggers) that stay inside its 1M requests + 400k GB-s free tier, or CPU-bound tasks where Cloud Run concurrency must be set to 1.",
  },
];

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebApplication",
      name: "Serverless Concurrency Simulator (AWS Lambda vs Google Cloud Run)",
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
        { "@type": "ListItem", position: 3, name: "Serverless Concurrency", item: url },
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

export default function ServerlessConcurrencySimulatorPage() {
  return (
    <div className="bg-slate-50 min-h-screen py-8 sm:py-12">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
        <nav className="flex items-center gap-2 text-xs text-slate-500 font-mono">
          <Link href="/" className="hover:text-blue-600">Home</Link>
          <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
          <Link href="/simulators" className="hover:text-blue-600">Simulators</Link>
          <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
          <span className="text-slate-800 font-medium">Serverless Concurrency</span>
        </nav>

        <header className="border-b border-slate-200 pb-6 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 font-semibold">
                Interactive Simulator
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200 font-semibold inline-flex items-center gap-1">
                <Zap className="h-3 w-3" /> Lambda vs Cloud Run Live
              </span>
            </div>
            <EmbedButton slug="serverless-concurrency" />
          </div>
          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-slate-900 tracking-tight">
            Serverless Concurrency Simulator: AWS Lambda vs Cloud Run
          </h1>
          <p className="text-base text-slate-600 max-w-3xl leading-relaxed">
            Compare 1:1 AWS Lambda microVMs against multi-concurrency Google Cloud Run containers under live traffic
            bursts — watching cold starts, container packing, and monthly bills react in real time.
          </p>
        </header>

        <ServerlessConcurrencySimulator />

        <article className="pt-12 border-t border-slate-200 text-slate-700 leading-relaxed space-y-8 text-sm max-w-4xl">
          <section className="p-5 rounded-2xl bg-white border border-slate-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <h2 className="font-bold text-slate-900 text-base">Need exact GB-second tiers or Arm64 tables?</h2>
              <p className="text-xs text-slate-600 mt-0.5">
                Use our dedicated serverless pricing calculators for exact monthly estimates and CSV export.
              </p>
            </div>
            <div className="flex flex-wrap gap-2 shrink-0">
              <Link
                href="/tools/aws-lambda-pricing-calculator"
                className="px-3.5 py-2 rounded-lg bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700"
              >
                AWS Lambda Calculator
              </Link>
              <Link
                href="/tools/cloud-run-vs-lambda-cost"
                className="px-3.5 py-2 rounded-lg border border-slate-300 bg-slate-50 text-slate-800 text-xs font-semibold hover:bg-slate-100"
              >
                Cloud Run vs Lambda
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
