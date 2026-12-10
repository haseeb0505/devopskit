import type { Metadata } from "next";
import Link from "next/link";
import ToolShell from "@/components/layout/ToolShell";
import CloudEgressCalculator from "@/components/tools/CloudEgressCalculator";
import { generateToolMetadata, generateStructuredData } from "@/lib/seo";

export const metadata: Metadata = generateToolMetadata(
  "Cloud Egress Cost Calculator: AWS vs GCP vs Azure (2026 Per-GB Rates)",
  "Compare cloud egress cost per GB across AWS, Google Cloud (GCP), and Microsoft Azure vs. CloudFront, Cloudflare CDN, and zero-egress R2 storage.",
  "cloud-egress-cost-calculator"
);

const faqs = [
  {
    question: "How much does cloud egress cost per GB on AWS, GCP, and Azure?",
    answer:
      "For the first 10 TB/month to the public internet (North America/Europe), AWS charges $0.09/GB, Microsoft Azure charges $0.087/GB, and Google Cloud Premium Tier charges $0.12/GB ($0.085/GB on Standard Tier). All three include 100 GB/month free.",
  },
  {
    question: "What is cloud egress bandwidth?",
    answer:
      "Cloud egress refers to data transferred out of a cloud provider's network (such as AWS S3, EC2, or GCS to the public internet or another region). Ingress (data uploaded into the cloud) is almost always free, while egress is billed per gigabyte.",
  },
  {
    question: "How does a CDN reduce cloud egress costs?",
    answer:
      "A Content Delivery Network caches static and cacheable API assets at edge locations. Serving 85–95% of traffic from CDN cache avoids pulling data repeatedly from your cloud origin, cutting both origin egress and latency. AWS also waives S3-to-CloudFront origin transfer fees.",
  },
  {
    question: "What is Cloudflare R2 zero-egress storage?",
    answer:
      "Cloudflare R2 is an S3-compatible object storage service that charges $0.00/GB for internet egress regardless of download volume, eliminating bandwidth penalties for media, datasets, and public downloads.",
  },
  {
    question: "Are cross-AZ and NAT Gateway transfers also billed as egress?",
    answer:
      "Yes. On AWS, cross-AZ traffic costs $0.01/GB each direction ($0.02/GB round-trip) and NAT Gateway data processing adds $0.045/GB on top of internet egress. Use our AWS NAT Gateway Cost Auditor to estimate those hidden charges.",
  },
];

export default function CloudEgressPage() {
  const structuredData = generateStructuredData(
    "Cloud Egress Cost Calculator: AWS vs GCP vs Azure",
    "Compare cloud egress cost per GB across AWS, GCP, and Azure, and calculate CDN cache-hit and Cloudflare R2 savings.",
    "cloud-egress-cost-calculator",
    faqs
  );

  return (
    <ToolShell
      slug="cloud-egress-cost-calculator"
      title="Cloud Egress Cost Calculator: AWS vs GCP vs Azure"
      description="Compare internet egress cost per GB across AWS, Google Cloud, and Microsoft Azure. Model CDN cache hit rates and zero-egress object storage savings."
      category="Cloud FinOps"
      categoryHref="/#cloud-finops"
      badge="Per-GB Rate Card"
    >
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={structuredData}
      />

      <CloudEgressCalculator />

      {/* Authoritative Technical Guide & Princeton GEO Benchmark Table */}
      <article className="mt-16 pt-12 border-t border-slate-200 text-slate-700 leading-relaxed space-y-8 text-sm">
        {/* Static HTML Table for Zero-JS AI Bot Extraction (PerplexityBot / GPTBot / ClaudeBot) */}
        <div className="bg-slate-50 border border-slate-200 rounded-xl p-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 mb-4 border-b border-slate-200">
            <div>
              <h3 className="font-bold text-slate-900 text-base">
                Cloud Egress & Data Transfer Benchmark Matrix (2026)
              </h3>
              <p className="text-xs text-slate-500">
                Data verified against official pricing documentation from AWS S3, Google Cloud, Microsoft Azure, and Cloudflare R2.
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
                  <th className="py-2 pr-3">Storage Provider</th>
                  <th className="py-2 px-3">Direct Internet Egress</th>
                  <th className="py-2 px-3">Origin to CDN Egress</th>
                  <th className="py-2 px-3">CDN Egress Rate</th>
                  <th className="py-2 px-3">Free Egress Tier</th>
                  <th className="py-2 pl-3">Official Docs</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-slate-600">
                <tr>
                  <td className="py-2.5 pr-3 font-medium text-slate-900">AWS S3 / EC2</td>
                  <td className="py-2.5 px-3 font-mono text-amber-900 font-semibold">$0.090 / GB</td>
                  <td className="py-2.5 px-3 font-mono text-emerald-700 font-semibold">$0.000 / GB (CloudFront)</td>
                  <td className="py-2.5 px-3 font-mono">$0.085 / GB</td>
                  <td className="py-2.5 px-3">100 GB / month free</td>
                  <td className="py-2.5 pl-3">
                    <a
                      href="https://aws.amazon.com/s3/pricing/"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-blue-600 hover:underline"
                    >
                      AWS S3 Docs ↗
                    </a>
                  </td>
                </tr>
                <tr>
                  <td className="py-2.5 pr-3 font-medium text-slate-900">Google Cloud Storage</td>
                  <td className="py-2.5 px-3 font-mono text-amber-900 font-semibold">$0.120 / GB</td>
                  <td className="py-2.5 px-3 font-mono text-blue-700 font-semibold">$0.080 / GB (Cloud CDN)</td>
                  <td className="py-2.5 px-3 font-mono">$0.080 / GB</td>
                  <td className="py-2.5 px-3">100 GB / month (Americas/EU)</td>
                  <td className="py-2.5 pl-3">
                    <a
                      href="https://cloud.google.com/storage/pricing"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-blue-600 hover:underline"
                    >
                      GCP Storage Docs ↗
                    </a>
                  </td>
                </tr>
                <tr>
                  <td className="py-2.5 pr-3 font-medium text-slate-900">Microsoft Azure Blob</td>
                  <td className="py-2.5 px-3 font-mono text-amber-900 font-semibold">$0.087 / GB</td>
                  <td className="py-2.5 px-3 font-mono text-indigo-700 font-semibold">$0.081 / GB (Azure CDN)</td>
                  <td className="py-2.5 px-3 font-mono">$0.081 / GB</td>
                  <td className="py-2.5 px-3">100 GB / month free</td>
                  <td className="py-2.5 pl-3">
                    <a
                      href="https://azure.microsoft.com/en-us/pricing/details/bandwidth/"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-blue-600 hover:underline"
                    >
                      Azure Bandwidth Docs ↗
                    </a>
                  </td>
                </tr>
                <tr>
                  <td className="py-2.5 pr-3 font-medium text-slate-900">Cloudflare R2</td>
                  <td className="py-2.5 px-3 font-mono text-emerald-700 font-bold">$0.000 / GB (Zero Egress)</td>
                  <td className="py-2.5 px-3 font-mono text-emerald-700 font-bold">$0.000 / GB</td>
                  <td className="py-2.5 px-3 font-mono text-emerald-700 font-bold">$0.000 / GB</td>
                  <td className="py-2.5 px-3 text-emerald-700 font-semibold">Unlimited Free Egress</td>
                  <td className="py-2.5 pl-3">
                    <a
                      href="https://www.cloudflare.com/developer-platform/r2/"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-blue-600 hover:underline"
                    >
                      Cloudflare R2 Docs ↗
                    </a>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
        <div className="space-y-4">
          <h2 className="text-2xl font-bold text-slate-900">
            AWS vs GCP vs Azure Egress Cost Comparison (1 TB to 100 TB)
          </h2>
          <p>
            In cloud computing economics, bandwidth entering a cloud provider
            (ingress) is almost universally free, while data leaving the cloud
            (egress) is heavily monetized. Hyperscalers charge{" "}
            <strong>$0.085 to $0.12 per GB</strong> for standard internet data
            transfer — turning 10 TB/month of video, model weights, or API
            payloads into a $900–$1,200/month line item.
          </p>
          <div className="overflow-x-auto bg-white border border-slate-200 rounded-xl p-4">
            <table className="w-full text-left text-xs border-collapse font-mono">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500 font-sans">
                  <th className="py-2 pr-3 font-semibold">Monthly Egress</th>
                  <th className="py-2 px-3 font-semibold">AWS ($0.09/GB)</th>
                  <th className="py-2 px-3 font-semibold">GCP Premium ($0.12/GB)</th>
                  <th className="py-2 px-3 font-semibold">Azure ($0.087/GB)</th>
                  <th className="py-2 pl-3 font-semibold">Cloudflare R2</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                <tr>
                  <td className="py-2 pr-3 font-sans font-medium text-slate-900">1 TB (1,000 GB)</td>
                  <td className="py-2 px-3">$90 / mo</td>
                  <td className="py-2 px-3">$120 / mo</td>
                  <td className="py-2 px-3">$87 / mo</td>
                  <td className="py-2 pl-3 text-emerald-700 font-semibold">$0 / mo</td>
                </tr>
                <tr>
                  <td className="py-2 pr-3 font-sans font-medium text-slate-900">10 TB (10,000 GB)</td>
                  <td className="py-2 px-3">$900 / mo</td>
                  <td className="py-2 px-3">$1,200 / mo</td>
                  <td className="py-2 px-3">$870 / mo</td>
                  <td className="py-2 pl-3 text-emerald-700 font-semibold">$0 / mo</td>
                </tr>
                <tr>
                  <td className="py-2 pr-3 font-sans font-medium text-slate-900">100 TB (100,000 GB)</td>
                  <td className="py-2 px-3">$9,000 / mo</td>
                  <td className="py-2 px-3">$12,000 / mo</td>
                  <td className="py-2 px-3">$8,700 / mo</td>
                  <td className="py-2 pl-3 text-emerald-700 font-semibold">$0 / mo</td>
                </tr>
              </tbody>
            </table>
          </div>
          <p className="text-xs text-slate-600">
            Running private subnets on AWS? NAT Gateway data processing ($0.045/GB) and accidental S3 routing can double
            your transfer bill. Audit your VPC layout with our{" "}
            <Link
              href="/tools/aws-nat-gateway-cost-auditor"
              className="text-blue-600 hover:underline font-medium"
            >
              AWS NAT Gateway &amp; Egress Cost Auditor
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
