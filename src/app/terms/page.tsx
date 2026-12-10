import type { Metadata } from "next";
import { siteConfig } from "@/config/site";
import { generatePageMetadata } from "@/lib/seo";
import { AlertTriangle, CheckCircle, Scale, FileText, Tag } from "lucide-react";

export const metadata: Metadata = generatePageMetadata(
  "Terms of Service & Cost Estimation Disclaimer",
  "Terms of service, trademark non-affiliation notice, and financial estimation disclaimers for DevOpsKit calculators and simulators.",
  "/terms"
);

export default function TermsPage() {
  return (
    <div className="py-12 sm:py-16 bg-slate-50 min-h-screen">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="border-b border-slate-200 pb-8 mb-10">
          <span className="px-3 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200 font-mono mb-4 inline-block shadow-2xs">
            Last Updated: December 10, 2026
          </span>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight mb-4">
            Terms of Service
          </h1>
          <p className="text-base text-slate-600 leading-relaxed">
            Please read these Terms of Service carefully before using the
            calculators, simulators, datasets, and technical guides provided by{" "}
            {siteConfig.shortName}.
          </p>
        </div>

        <div className="space-y-8 text-sm text-slate-700 leading-relaxed">
          <section className="space-y-3 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
            <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
              <Scale className="h-5 w-5 text-blue-600" />
              1. Acceptance of Terms
            </h2>
            <p>
              By accessing and using {siteConfig.domain}, you agree to be bound
              by these Terms of Service and all applicable laws and regulations.
              If you do not agree with any of these terms, please discontinue use
              of this site.
            </p>
          </section>

          <section className="space-y-3 p-6 rounded-2xl border border-amber-300 bg-amber-50/60 shadow-sm">
            <h2 className="text-xl font-bold text-amber-900 flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-amber-600" />
              2. Financial &amp; Cost Estimation Disclaimer
            </h2>
            <p className="text-amber-900 font-medium">
              All calculations, cost comparisons, pricing projections, and
              capacity estimates provided on this website are for informational,
              planning, and educational purposes only and do not constitute
              billing guarantees or financial advice.
            </p>
            <ul className="list-disc pl-5 space-y-2 text-amber-950 text-xs">
              <li>
                Cloud hyperscalers (AWS, Google Cloud, Microsoft Azure, Cloudflare)
                and AI providers (OpenAI, Anthropic, Google, DeepSeek) update
                pricing schedules, billing tiers, free-tier thresholds, and
                regional rates without notice.
              </li>
              <li>
                Actual cloud bills may incur ancillary charges not modeled in
                simplified formulas, including VPC interconnects, cross-region
                transfers, snapshots, taxes, and enterprise support plans.
              </li>
              <li>
                Always verify final pricing directly with official vendor rate
                cards and billing calculators before making production
                commitments. {siteConfig.shortName} is provided &ldquo;as is&rdquo;
                without warranty of any kind and accepts no liability for billing
                discrepancies.
              </li>
            </ul>
          </section>

          <section className="space-y-3 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
            <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
              <Tag className="h-5 w-5 text-slate-700" />
              3. Trademark &amp; Non-Affiliation Disclaimer
            </h2>
            <p>
              {siteConfig.shortName} is an independent engineering resource and is
              not affiliated with, endorsed by, or sponsored by Amazon Web Services
              (AWS), Google LLC (Google Cloud / Gemini), Microsoft Corporation
              (Azure), Cloudflare, OpenAI, Anthropic, DeepSeek, NVIDIA, AMD, Meta,
              Alibaba Cloud, or the Cloud Native Computing Foundation (Kubernetes).
              All product names, model names, and trademarks belong to their
              respective owners and are used solely for identification and
              comparison.
            </p>
          </section>

          <section className="space-y-3 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
            <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
              <CheckCircle className="h-5 w-5 text-emerald-600" />
              4. Permitted Use &amp; Intellectual Property
            </h2>
            <p>
              {siteConfig.shortName} grants you a personal, non-exclusive,
              royalty-free license to use the interactive calculators and
              simulators, embed widgets using our provided embed URLs, and export
              cost breakdowns for personal, educational, or commercial
              architectural planning. Our public JSON pricing dataset (
              <code>/data/pricing.json</code>) is licensed under CC BY 4.0.
            </p>
            <p>
              Automated bulk republishing of our original written technical guides
              or attempting to disrupt our infrastructure is prohibited.
            </p>
          </section>

          <section className="space-y-3 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
            <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
              <FileText className="h-5 w-5 text-indigo-600" />
              5. Limitation of Liability &amp; Applicable Law
            </h2>
            <p>
              To the maximum extent permitted by applicable law,{" "}
              {siteConfig.shortName} and its maintainers shall not be liable for
              any indirect, incidental, special, or consequential damages arising
              from your use of the calculators, simulations, or published
              benchmarks. Any dispute arising under these Terms shall be resolved
              in accordance with applicable consumer and commercial laws of the
              jurisdiction in which the site operator is established, after first
              giving written notice to{" "}
              <a
                href={`mailto:${siteConfig.contactEmail}`}
                className="text-blue-600 font-mono underline"
              >
                {siteConfig.contactEmail}
              </a>
              .
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
