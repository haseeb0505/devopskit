import type { Metadata } from "next";
import Link from "next/link";
import { generatePageMetadata } from "@/lib/seo";
import { Shield, CheckCircle, BookOpen, FileCheck, RefreshCw } from "lucide-react";

export const metadata: Metadata = generatePageMetadata(
  "About — Methodology & Editorial Policy",
  "Learn about DevOpsKit's client-side architecture, pricing verification methodology, editorial independence policy, and engineering maintainers.",
  "/about"
);

export default function AboutPage() {
  return (
    <div className="py-12 sm:py-16 bg-slate-50 min-h-screen">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="border-b border-slate-200 pb-8 mb-10">
          <span className="px-3 py-1 rounded-full text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-200 font-mono mb-4 inline-block shadow-2xs">
            Mission, Methodology &amp; Editorial Policy
          </span>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight mb-4">
            Transparent Cloud FinOps &amp; AI Infrastructure Economics
          </h1>
          <p className="text-lg text-slate-600 leading-relaxed">
            DevOpsKit was built to solve a recurring engineering problem: cloud
            and AI infrastructure bills are volatile, pricing models span dozens
            of hidden line items, and most calculators require logins, gate
            formulas behind sales calls, or send internal inputs to remote servers.
          </p>
        </div>

        <div className="space-y-8 text-slate-700 leading-relaxed text-sm sm:text-base">
          <section className="space-y-4 bg-white p-6 sm:p-8 rounded-2xl border border-slate-200 shadow-sm">
            <h2 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
              <Shield className="h-6 w-6 text-emerald-600 shrink-0" />
              1. 100% Client-Side Computation Architecture
            </h2>
            <p>
              When planning production capacity or auditing cloud bills, engineers
              frequently work with sensitive inputs: system prompt sizes, monthly
              request volumes, JWT tokens, JSON payloads, or private VPC routing
              assumptions.
            </p>
            <p>
              Every calculator and interactive simulator on{" "}
              <strong className="text-slate-900">DevOpsKit</strong> runs entirely
              inside your browser using static assets and local JavaScript math. We
              operate <span className="text-emerald-700 font-semibold">zero backend databases</span>,
              store <span className="text-emerald-700 font-semibold">zero user inputs</span>,
              and require zero accounts. For full details on third-party advertising
              disclosures, see our{" "}
              <Link href="/privacy-policy" className="text-blue-600 hover:underline">
                Privacy Policy
              </Link>
              .
            </p>
          </section>

          <section id="methodology" className="space-y-4 bg-white p-6 sm:p-8 rounded-2xl border border-slate-200 shadow-sm">
            <h2 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
              <FileCheck className="h-6 w-6 text-blue-600 shrink-0" />
              2. Pricing Data &amp; Calculation Methodology
            </h2>
            <p>
              All baseline unit rates across AWS, Google Cloud, Microsoft Azure,
              Cloudflare, OpenAI, Anthropic, Google Gemini, DeepSeek, and cloud GPU
              providers are stored in a centralized, version-controlled JSON dataset (
              <a
                href="/data/pricing.json"
                className="text-blue-600 hover:underline font-mono text-sm"
              >
                /data/pricing.json
              </a>
              ) published under Creative Commons Attribution 4.0 (CC BY 4.0).
            </p>
            <ul className="space-y-2.5 list-none pl-1 text-sm">
              <li className="flex items-start gap-2.5">
                <CheckCircle className="h-5 w-5 text-blue-600 shrink-0 mt-0.5" />
                <span>
                  <strong className="text-slate-900">Primary Vendor Sources Only:</strong>{" "}
                  Unit prices are sourced directly from official public on-demand US-East
                  (<code>us-east-1</code> / <code>us-central1</code>) vendor rate cards rather
                  than third-party aggregators.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle className="h-5 w-5 text-blue-600 shrink-0 mt-0.5" />
                <span>
                  <strong className="text-slate-900">Automated Pre-Build Validation:</strong>{" "}
                  Every build runs automated schema validation and unit tests covering
                  tiered billing math, free-tier deductions, KV cache sizing formulas,
                  and simulator step invariants.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle className="h-5 w-5 text-blue-600 shrink-0 mt-0.5" />
                <span>
                  <strong className="text-slate-900">Transparent Assumptions:</strong>{" "}
                  Every tool surfaces its underlying assumptions (such as GQA KV cache
                  bytes/token, 90% GPU VRAM utilization, or AWS NAT Gateway $0.045/GB
                  processing fees) so teams can cross-check results against their own
                  billing exports.
                </span>
              </li>
            </ul>
          </section>

          <section id="editorial-policy" className="space-y-4 bg-white p-6 sm:p-8 rounded-2xl border border-slate-200 shadow-sm">
            <h2 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
              <BookOpen className="h-6 w-6 text-indigo-600 shrink-0" />
              3. Editorial Standards &amp; Independence Policy
            </h2>
            <p>
              Our engineering guides, benchmark reports, and comparison calculators
              are written and reviewed by practicing cloud infrastructure and AI
              platform engineers. We follow strict editorial guidelines:
            </p>
            <ul className="list-disc pl-5 space-y-2 text-sm text-slate-600">
              <li>
                <strong className="text-slate-900">No Paid Placements or Sponsored Rankings:</strong>{" "}
                No cloud provider, GPU rental vendor, or AI lab pays to influence
                default selections, comparison outputs, or editorial recommendations.
              </li>
              <li>
                <strong className="text-slate-900">Reproducible Formulas:</strong>{" "}
                Every numerical claim in our{" "}
                <Link href="/blog" className="text-blue-600 hover:underline">
                  engineering blog
                </Link>{" "}
                and{" "}
                <Link
                  href="/reports/2026-llm-cloud-pricing-index"
                  className="text-blue-600 hover:underline"
                >
                  2026 Pricing Index
                </Link>{" "}
                maps directly to an interactive calculator or simulator so readers can
                reproduce and stress-test the numbers.
              </li>
              <li>
                <strong className="text-slate-900">Rapid Corrections:</strong>{" "}
                When a vendor changes public pricing or a reader flags a formula edge
                case, we verify against official documentation and publish updates with
                a visible revision timestamp.
              </li>
            </ul>
          </section>

          <section className="space-y-4 bg-white p-6 sm:p-8 rounded-2xl border border-slate-200 shadow-sm">
            <h2 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
              <RefreshCw className="h-6 w-6 text-slate-700 shrink-0" />
              4. Update Cadence &amp; Who Maintains DevOpsKit
            </h2>
            <p>
              DevOpsKit is independently maintained by cloud FinOps and AI systems
              engineers. Public rate cards are audited monthly and immediately
              following major provider pricing announcements (such as new flagship
              model releases, prompt caching tier revisions, or cloud egress changes).
            </p>
          </section>

          <div className="p-6 rounded-2xl border border-blue-200 bg-blue-50/60 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-2xs">
            <div>
              <h3 className="font-semibold text-slate-900 text-base">
                Spotted a rate-card change or formula edge case?
              </h3>
              <p className="text-sm text-slate-600 mt-1">
                Send us the vendor documentation link and we will verify and update the dataset.
              </p>
            </div>
            <Link
              href="/contact"
              className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm transition-colors shrink-0 shadow-xs"
            >
              Contact Maintainers
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
