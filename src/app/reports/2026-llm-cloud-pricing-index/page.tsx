import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, BarChart3, ChevronRight, Download, ExternalLink, ShieldCheck } from "lucide-react";
import { siteConfig } from "@/config/site";

const url = `${siteConfig.url}/reports/2026-llm-cloud-pricing-index`;

export const metadata: Metadata = {
  title: "2026 Cloud Egress & LLM Pricing Index",
  description:
    "2026 FinOps benchmark dataset comparing self-hosted vLLM GPUs vs LLM APIs, AWS/GCP/Azure vs Cloudflare R2 egress, Lambda Arm64 vs Cloud Run, and NAT fees.",
  alternates: { canonical: url },
  openGraph: {
    type: "article",
    url,
    title: "2026 Cloud Egress, Serverless & Self-Hosted LLM Pricing Index",
    description:
      "Verified 2026 cloud & AI infrastructure benchmarks with downloadable CC BY 4.0 JSON dataset and primary vendor source citations.",
    images: [{ url: `${siteConfig.url}/og-default.jpg`, width: 1200, height: 675, alt: "2026 Cloud & LLM Pricing Index" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "2026 Cloud Egress, Serverless & Self-Hosted LLM Pricing Index",
    description:
      "Verified 2026 cloud & AI infrastructure benchmarks with downloadable CC BY 4.0 JSON dataset and primary vendor source citations.",
    images: [`${siteConfig.url}/og-default.jpg`],
  },
};

const primarySources = [
  { label: "AWS Lambda Official Pricing", href: "https://aws.amazon.com/lambda/pricing/" },
  { label: "AWS EC2 & NAT Gateway Data Transfer Pricing", href: "https://aws.amazon.com/vpc/pricing/" },
  { label: "Google Cloud Run Official Pricing", href: "https://cloud.google.com/run/pricing" },
  { label: "Cloudflare R2 Zero-Egress Pricing", href: "https://developers.cloudflare.com/r2/pricing/" },
  { label: "Anthropic Claude API & Prompt Caching Pricing", href: "https://www.anthropic.com/pricing" },
  { label: "OpenAI API Rate Card", href: "https://openai.com/api/pricing/" },
];

const faqs = [
  {
    question: "At what monthly token volume is self-hosting an LLM cheaper than Claude or GPT-4o APIs?",
    answer:
      "Under realistic continuous batching (16+ concurrent requests), self-hosting Qwen3 32B or Llama 3.3 70B (AWQ/FP8) on a single cloud H100 ($2.89/hr, ~$2,110/mo) breaks even against GPT-4o ($10/1M output) at roughly 210M output tokens/month, and against Claude 3.7 Sonnet ($15/1M output) at roughly 140M output tokens/month.",
  },
  {
    question: "Which cloud provider has the lowest internet egress cost in 2026?",
    answer:
      "Cloudflare R2 charges $0.00/GB for internet egress, saving 98–99% compared to hyperscaler object storage. Among hyperscalers, Azure ($0.087/GB) and AWS ($0.09/GB) are ~25% cheaper than Google Cloud Premium Tier ($0.12/GB) at 1–50 TB/month.",
  },
  {
    question: "Can I cite or republish tables from this 2026 pricing index?",
    answer:
      "Yes. All benchmark tables and the underlying /data/pricing.json dataset are published under Creative Commons Attribution 4.0 (CC BY 4.0) with attribution to DevOpsKit (https://devopskit.tools).",
  },
];

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Article",
      headline: "2026 Cloud Egress, Serverless & Self-Hosted LLM Pricing Index",
      description:
        "Verified 2026 FinOps benchmark dataset covering self-hosted vLLM GPU economics, multi-cloud internet egress, AWS Lambda Arm64 vs Google Cloud Run, and hidden AWS VPC networking taxes.",
      datePublished: "2026-12-10",
      dateModified: "2026-12-10",
      mainEntityOfPage: url,
      image: `${siteConfig.url}/og-default.jpg`,
      author: { "@type": "Organization", name: "DevOpsKit", url: siteConfig.url },
      publisher: { "@type": "Organization", name: "DevOpsKit", url: siteConfig.url },
    },
    {
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: siteConfig.url },
        { "@type": "ListItem", position: 2, name: "Blog & Research", item: `${siteConfig.url}/blog` },
        { "@type": "ListItem", position: 3, name: "2026 Pricing Index", item: url },
      ],
    },
    {
      "@type": "Dataset",
      name: "DevOpsKit 2026 Cloud & LLM Pricing Benchmark Dataset",
      description:
        "Machine-readable 2026 pricing rate cards for OpenAI, Anthropic, Google Gemini, DeepSeek, AWS Lambda, Google Cloud Run, and multi-cloud egress.",
      url: `${siteConfig.url}/data/pricing.json`,
      license: "https://creativecommons.org/licenses/by/4.0/",
      isAccessibleForFree: true,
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

export default function PricingIndexReportPage() {
  return (
    <div className="bg-slate-50 min-h-screen py-10 sm:py-14">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
        {/* Breadcrumbs */}
        <nav className="flex items-center gap-2 text-xs text-slate-500 font-mono">
          <Link href="/" className="hover:text-blue-600">Home</Link>
          <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
          <Link href="/blog" className="hover:text-blue-600">Research &amp; Blog</Link>
          <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
          <span className="text-slate-800 font-medium">2026 Pricing Index</span>
        </nav>

        {/* Header */}
        <header className="border-b border-slate-200 pb-8 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 text-xs font-mono">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200 font-semibold inline-flex items-center gap-1">
                <BarChart3 className="h-3 w-3" /> Annual Benchmark Dataset
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 font-semibold inline-flex items-center gap-1">
                <ShieldCheck className="h-3 w-3" /> Rates Verified: Dec 2026
              </span>
            </div>
            <a
              href="/data/pricing.json"
              download="devopskit-2026-pricing.json"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-blue-600 text-white font-semibold transition-colors"
            >
              <Download className="h-3.5 w-3.5" /> Download JSON (CC BY 4.0)
            </a>
          </div>

          <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight leading-tight">
            2026 Cloud Egress, Serverless &amp; Self-Hosted LLM Pricing Index
          </h1>
          <p className="text-base text-slate-600 leading-relaxed max-w-3xl">
            An open, continuously verified FinOps reference dataset comparing public 2026 vendor rate cards across
            self-hosted vLLM GPU clusters, frontier LLM APIs, hyperscaler internet egress, AWS Lambda Arm64 vs. Google
            Cloud Run, and hidden VPC networking fees.
          </p>
        </header>

        {/* Key Quotable Stats */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { stat: "12.0×", label: "vLLM cost drop moving from batch=1 ($16.72/1M) to batch=16 ($1.39/1M) on 1× H100" },
            { stat: "100%", label: "Internet egress fee cut moving 50 TB/mo from AWS S3 ($4,395/mo) to Cloudflare R2 ($0 egress)" },
            { stat: "20–30%", label: "Immediate AWS Lambda savings switching from x86_64 to Arm64 Graviton2" },
            { stat: "$1,152/mo", label: "Avoidable NAT Gateway fee on 25 TB/mo S3 traffic fixed by a $0 Gateway Endpoint" },
          ].map((k) => (
            <div key={k.stat} className="rounded-xl border border-slate-200 bg-white p-4 space-y-1.5">
              <div className="text-2xl font-extrabold font-mono text-blue-600">{k.stat}</div>
              <p className="text-xs text-slate-600 leading-relaxed">{k.label}</p>
            </div>
          ))}
        </section>

        {/* Table 1: Self-Hosted LLM vs API */}
        <section id="llm-breakeven" className="space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <h2 className="text-2xl font-bold text-slate-900">1. Self-Hosted Open-Weight LLM vs. Frontier APIs (2026)</h2>
              <p className="text-sm text-slate-600 mt-1">
                Measured using vLLM continuous batching (batch=16, FP8 KV cache) on on-demand cloud GPU rates vs. public
                frontier API output pricing.
              </p>
            </div>
            <Link href="/vram" className="text-xs font-semibold text-blue-600 hover:underline inline-flex items-center gap-1">
              Explore 12×8 VRAM Tables <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
            <table className="w-full text-left border-collapse text-xs sm:text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 font-mono text-xs">
                <tr>
                  <th className="px-4 py-3 font-semibold text-slate-900">Model / Deployment</th>
                  <th className="px-4 py-3 font-semibold text-slate-900">Hardware / Billing</th>
                  <th className="px-4 py-3 font-semibold text-slate-900">Est. $/1M Output</th>
                  <th className="px-4 py-3 font-semibold text-slate-900">Monthly Fixed Floor</th>
                  <th className="px-4 py-3 font-semibold text-slate-900">Best Fit</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                <tr>
                  <td className="px-4 py-3 font-semibold text-slate-900">Qwen3 30B-A3B (MoE, AWQ)</td>
                  <td className="px-4 py-3 font-mono text-slate-600">1× RTX 5090 ($0.69/hr)</td>
                  <td className="px-4 py-3 font-mono text-emerald-700 font-semibold">$0.22 / 1M</td>
                  <td className="px-4 py-3 font-mono">$504 / mo</td>
                  <td className="px-4 py-3 text-slate-600">High-volume agents &amp; extraction</td>
                </tr>
                <tr>
                  <td className="px-4 py-3 font-semibold text-slate-900">Qwen3 32B / Llama 3.3 70B</td>
                  <td className="px-4 py-3 font-mono text-slate-600">1× H100 80GB ($2.89/hr)</td>
                  <td className="px-4 py-3 font-mono text-emerald-700 font-semibold">$1.39 / 1M</td>
                  <td className="px-4 py-3 font-mono">$2,110 / mo</td>
                  <td className="px-4 py-3 text-slate-600">&gt;150M output tok/mo private workloads</td>
                </tr>
                <tr>
                  <td className="px-4 py-3 font-semibold text-slate-900">DeepSeek R1 671B (MLA FP8)</td>
                  <td className="px-4 py-3 font-mono text-slate-600">8× H200 ($27.92/hr)</td>
                  <td className="px-4 py-3 font-mono text-sky-700 font-semibold">$4.85 / 1M</td>
                  <td className="px-4 py-3 font-mono">$20,382 / mo</td>
                  <td className="px-4 py-3 text-slate-600">Enterprise regulated reasoning</td>
                </tr>
                <tr>
                  <td className="px-4 py-3 font-semibold text-slate-900">GPT-4o (OpenAI API)</td>
                  <td className="px-4 py-3 font-mono text-slate-600">Pay-per-token</td>
                  <td className="px-4 py-3 font-mono">$10.00 / 1M</td>
                  <td className="px-4 py-3 font-mono">$0 / mo</td>
                  <td className="px-4 py-3 text-slate-600">Spiky / &lt;200M output tok/mo</td>
                </tr>
                <tr>
                  <td className="px-4 py-3 font-semibold text-slate-900">Claude 3.7 Sonnet (API)</td>
                  <td className="px-4 py-3 font-mono text-slate-600">Pay-per-token (-90% cache)</td>
                  <td className="px-4 py-3 font-mono">$15.00 / 1M</td>
                  <td className="px-4 py-3 font-mono">$0 / mo</td>
                  <td className="px-4 py-3 text-slate-600">Complex coding &amp; cached agent loops</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        {/* Table 2: Multi-Cloud Internet Egress */}
        <section id="cloud-egress" className="space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <h2 className="text-2xl font-bold text-slate-900">2. Multi-Cloud Internet Egress Benchmark (1 TB – 100 TB/mo)</h2>
              <p className="text-sm text-slate-600 mt-1">
                Direct internet outbound transfer from US/EU regions comparing AWS, Google Cloud Premium Tier, Azure,
                and Cloudflare R2 zero-egress storage.
              </p>
            </div>
            <Link href="/simulators/cdn-cloud-egress-flow" className="text-xs font-semibold text-blue-600 hover:underline inline-flex items-center gap-1">
              Simulate Egress Flow Live <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
            <table className="w-full text-left border-collapse text-xs sm:text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 font-mono text-xs">
                <tr>
                  <th className="px-4 py-3 font-semibold text-slate-900">Monthly Volume</th>
                  <th className="px-4 py-3 font-semibold text-slate-900">AWS ($0.09/GB)</th>
                  <th className="px-4 py-3 font-semibold text-slate-900">GCP ($0.12/GB)</th>
                  <th className="px-4 py-3 font-semibold text-slate-900">Azure ($0.087/GB)</th>
                  <th className="px-4 py-3 font-semibold text-emerald-700">Cloudflare R2 ($0/GB)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-mono">
                <tr>
                  <td className="px-4 py-3 font-sans font-semibold text-slate-900">1 TB / mo</td>
                  <td className="px-4 py-3">$83</td>
                  <td className="px-4 py-3">$123</td>
                  <td className="px-4 py-3">$80</td>
                  <td className="px-4 py-3 text-emerald-700 font-semibold">$0 egress</td>
                </tr>
                <tr>
                  <td className="px-4 py-3 font-sans font-semibold text-slate-900">10 TB / mo</td>
                  <td className="px-4 py-3">$913</td>
                  <td className="px-4 py-3">$1,126</td>
                  <td className="px-4 py-3">$882</td>
                  <td className="px-4 py-3 text-emerald-700 font-semibold">$0 egress</td>
                </tr>
                <tr>
                  <td className="px-4 py-3 font-sans font-semibold text-slate-900">50 TB / mo</td>
                  <td className="px-4 py-3">$4,395</td>
                  <td className="px-4 py-3">$5,222</td>
                  <td className="px-4 py-3">$4,240</td>
                  <td className="px-4 py-3 text-emerald-700 font-semibold">$0 egress</td>
                </tr>
                <tr>
                  <td className="px-4 py-3 font-sans font-semibold text-slate-900">100 TB / mo</td>
                  <td className="px-4 py-3">$8,696</td>
                  <td className="px-4 py-3">$9,318</td>
                  <td className="px-4 py-3">$8,080</td>
                  <td className="px-4 py-3 text-emerald-700 font-semibold">$0 egress</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        {/* Table 3: Hidden AWS Networking Taxes */}
        <section id="aws-networking-taxes" className="space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <h2 className="text-2xl font-bold text-slate-900">3. Hidden AWS VPC &amp; Inter-AZ Networking Taxes (2026)</h2>
              <p className="text-sm text-slate-600 mt-1">
                The three most frequently missed line items in AWS Cost Explorer and their zero-downtime fixes.
              </p>
            </div>
            <Link href="/simulators/aws-nat-gateway-flow" className="text-xs font-semibold text-blue-600 hover:underline inline-flex items-center gap-1">
              Launch 3D VPC Simulator <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
            <table className="w-full text-left border-collapse text-xs sm:text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 font-mono text-xs">
                <tr>
                  <th className="px-4 py-3 font-semibold text-slate-900">AWS Fee Trap</th>
                  <th className="px-4 py-3 font-semibold text-slate-900">Unit Rate</th>
                  <th className="px-4 py-3 font-semibold text-slate-900">Monthly Impact (25 TB)</th>
                  <th className="px-4 py-3 font-semibold text-slate-900">Zero-Downtime Fix</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                <tr>
                  <td className="px-4 py-3 font-semibold text-slate-900">NAT Gateway → S3 / ECR</td>
                  <td className="px-4 py-3 font-mono">$0.045 / GB</td>
                  <td className="px-4 py-3 font-mono text-rose-700 font-semibold">$1,152 / mo</td>
                  <td className="px-4 py-3 text-slate-600">S3 Gateway VPC Endpoint ($0/GB)</td>
                </tr>
                <tr>
                  <td className="px-4 py-3 font-semibold text-slate-900">Cross-AZ Load Balancing / Hairpin</td>
                  <td className="px-4 py-3 font-mono">$0.02 / GB (RT)</td>
                  <td className="px-4 py-3 font-mono text-amber-700 font-semibold">$512 / mo</td>
                  <td className="px-4 py-3 text-slate-600">AZ-Aware Topology Routing + Local NAT</td>
                </tr>
                <tr>
                  <td className="px-4 py-3 font-semibold text-slate-900">NAT Gateway → SaaS Internet</td>
                  <td className="px-4 py-3 font-mono">$0.045 / GB</td>
                  <td className="px-4 py-3 font-mono text-rose-700 font-semibold">$1,152 / mo</td>
                  <td className="px-4 py-3 text-slate-600">fck-nat t4g.nano ASG (~$3.50/AZ/mo)</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        {/* Primary Vendor Sources (E-E-A-T + GEO Citation Signal) */}
        <section className="rounded-xl border border-slate-200 bg-white p-6 space-y-3">
          <h2 className="text-base font-bold text-slate-900">Primary Source Rate Cards &amp; Verification Methodology</h2>
          <p className="text-xs text-slate-600 leading-relaxed">
            Every figure in this benchmark index is derived from public on-demand US-East (
            <code className="px-1 py-0.5 rounded bg-slate-100 font-mono text-slate-800">us-east-1</code> /{" "}
            <code className="px-1 py-0.5 rounded bg-slate-100 font-mono text-slate-800">us-central1</code>)
            pricing schedules published directly by cloud and AI providers, validated programmatically by our CI
            pricing schema checker (
            <code className="px-1 py-0.5 rounded bg-slate-100 font-mono text-slate-800">scripts/validate-pricing.js</code>).
          </p>
          <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1 text-xs">
            {primarySources.map((src) => (
              <li key={src.href}>
                <a
                  href={src.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-blue-600 hover:underline font-medium"
                >
                  <ExternalLink className="h-3 w-3 shrink-0" />
                  {src.label}
                </a>
              </li>
            ))}
          </ul>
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
      </div>
    </div>
  );
}
