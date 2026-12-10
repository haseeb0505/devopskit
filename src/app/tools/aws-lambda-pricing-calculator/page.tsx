import type { Metadata } from "next";
import Link from "next/link";
import ToolShell from "@/components/layout/ToolShell";
import AwsLambdaPricingCalculator from "@/components/tools/AwsLambdaPricingCalculator";
import { generateToolMetadata, generateStructuredData } from "@/lib/seo";

export const metadata: Metadata = generateToolMetadata(
  "AWS Lambda Pricing Calculator (2026): x86 vs Arm64",
  "Calculate monthly AWS Lambda costs across x86 and Arm64 (Graviton). Includes the always-free tier, volume duration tiers, ephemeral /tmp storage, and memory sizing.",
  "aws-lambda-pricing-calculator"
);

const faqs = [
  {
    question: "How is AWS Lambda pricing calculated?",
    answer:
      "AWS Lambda bills on two main dimensions: number of requests ($0.20 per 1 million requests after the free tier) and compute duration measured in GB-seconds (allocated memory in GB multiplied by execution time in seconds, billed at 1 ms granularity). Ephemeral /tmp storage beyond 512 MB is billed separately per GB-second.",
  },
  {
    question: "How much cheaper is Arm64 (Graviton) than x86 on AWS Lambda?",
    answer:
      "Arm64 (AWS Graviton2) costs $0.0000133334 per GB-second in Tier 1 compared to $0.0000166667 on x86 — a 20% lower duration rate. Request pricing ($0.20 per 1M) is identical on both architectures. For Node.js, Python, Go, and Rust workloads, Arm64 often runs slightly faster too, yielding 20–30% total savings.",
  },
  {
    question: "Does the AWS Lambda free tier expire after 12 months?",
    answer:
      "No. AWS Lambda includes a permanent Always-Free tier of 1 million requests and 400,000 GB-seconds of compute per month, shared across x86 and Arm functions in your account.",
  },
  {
    question: "Why can increasing Lambda memory actually lower my bill?",
    answer:
      "AWS Lambda allocates vCPU linearly with memory (1,769 MB equals 1 full vCPU). For CPU-bound workloads, doubling memory doubles CPU and can cut execution time in half — resulting in the same or lower GB-seconds while also reducing latency.",
  },
  {
    question: "What costs are NOT included in base AWS Lambda compute pricing?",
    answer:
      "API Gateway ($1.00–$3.50 per 1M requests), CloudWatch Logs ingestion ($0.50/GB), NAT Gateway data processing ($0.045/GB if your Lambda runs inside a private VPC), and Provisioned Concurrency are billed separately and frequently exceed the Lambda compute bill itself.",
  },
];

export default function AwsLambdaPricingPage() {
  const structuredData = generateStructuredData(
    "AWS Lambda Pricing Calculator",
    "Estimate monthly AWS Lambda costs for x86 and Arm64 (Graviton) functions including free tier, GB-second volume tiers, and ephemeral storage.",
    "aws-lambda-pricing-calculator",
    faqs
  );

  return (
    <ToolShell
      slug="aws-lambda-pricing-calculator"
      title="AWS Lambda Pricing Calculator"
      description="Estimate your monthly AWS Lambda bill across x86_64 and Arm64 (Graviton). Models 1 ms duration billing, volume discount tiers, ephemeral /tmp storage, and the always-free tier."
      category="Cloud FinOps"
      categoryHref="/#cloud-finops"
      badge="2026 Rate Card"
    >
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={structuredData}
      />

      <AwsLambdaPricingCalculator />

      <article className="mt-16 pt-12 border-t border-slate-200 text-slate-700 leading-relaxed space-y-8 text-sm">
        {/* Static Pricing Rate Card Table */}
        <div className="bg-slate-50 border border-slate-200 rounded-xl p-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 mb-4 border-b border-slate-200">
            <div>
              <h2 className="font-bold text-slate-900 text-base">
                AWS Lambda Official Pricing Rate Card (us-east-1, 2026)
              </h2>
              <p className="text-xs text-slate-500">
                Standard on-demand rates for x86_64 and Arm64 (Graviton2). Always-free tier applies monthly.
              </p>
            </div>
            <span className="text-[11px] font-mono text-amber-700 bg-amber-50 px-2.5 py-1 rounded border border-amber-200 mt-2 sm:mt-0 w-fit">
              1 ms Billing Granularity
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500 font-mono">
                  <th className="py-2 pr-4 font-semibold">Pricing Dimension</th>
                  <th className="py-2 px-3 font-semibold">x86_64</th>
                  <th className="py-2 px-3 font-semibold">Arm64 (Graviton)</th>
                  <th className="py-2 pl-3 font-semibold">Notes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 font-mono">
                <tr>
                  <td className="py-2.5 pr-4 font-sans font-medium text-slate-900">Requests</td>
                  <td className="py-2.5 px-3">$0.20 / 1M</td>
                  <td className="py-2.5 px-3">$0.20 / 1M</td>
                  <td className="py-2.5 pl-3 font-sans text-slate-600">First 1M/mo always free</td>
                </tr>
                <tr>
                  <td className="py-2.5 pr-4 font-sans font-medium text-slate-900">Duration (Tier 1)</td>
                  <td className="py-2.5 px-3">$0.0000166667 / GB-s</td>
                  <td className="py-2.5 px-3 text-emerald-700 font-semibold">$0.0000133334 / GB-s</td>
                  <td className="py-2.5 pl-3 font-sans text-slate-600">First 6B (x86) / 7.5B (Arm) GB-s; 400k free</td>
                </tr>
                <tr>
                  <td className="py-2.5 pr-4 font-sans font-medium text-slate-900">Duration (Tier 2)</td>
                  <td className="py-2.5 px-3">$0.0000150000 / GB-s</td>
                  <td className="py-2.5 px-3 text-emerald-700 font-semibold">$0.0000120001 / GB-s</td>
                  <td className="py-2.5 pl-3 font-sans text-slate-600">Next 9B (x86) / 11.25B (Arm) GB-s (10% off)</td>
                </tr>
                <tr>
                  <td className="py-2.5 pr-4 font-sans font-medium text-slate-900">Duration (Tier 3)</td>
                  <td className="py-2.5 px-3">$0.0000133334 / GB-s</td>
                  <td className="py-2.5 px-3 text-emerald-700 font-semibold">$0.0000106667 / GB-s</td>
                  <td className="py-2.5 pl-3 font-sans text-slate-600">Over 15B (x86) / 18.75B (Arm) GB-s (20% off)</td>
                </tr>
                <tr>
                  <td className="py-2.5 pr-4 font-sans font-medium text-slate-900">Ephemeral /tmp Storage</td>
                  <td className="py-2.5 px-3">$0.0000000309 / GB-s</td>
                  <td className="py-2.5 px-3">$0.0000000309 / GB-s</td>
                  <td className="py-2.5 pl-3 font-sans text-slate-600">First 512 MB included free (up to 10,240 MB)</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        {/* Formula & Worked Examples */}
        <section className="space-y-4">
          <h2 className="text-xl font-bold text-slate-900">
            How the AWS Lambda Pricing Formula Works
          </h2>
          <p>
            Every Lambda invocation bills for two separate items: a flat per-request charge and a compute charge
            proportional to <strong>GB-seconds</strong>.
          </p>
          <div className="bg-slate-900 text-slate-100 rounded-xl p-4 font-mono text-xs overflow-x-auto">
            <div>GB-seconds = Invocations × (Duration_ms / 1000) × (Memory_MB / 1024)</div>
            <div className="mt-1 text-emerald-400">
              Monthly Bill = max(0, Invocations − 1,000,000) × $0.20 / 1M + max(0, GB-seconds − 400,000) × Rate
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 rounded-xl bg-white border border-slate-200 space-y-2">
              <h3 className="font-semibold text-slate-900">Example 1: REST API (10M reqs, 512 MB, 150 ms)</h3>
              <ul className="list-disc pl-5 space-y-1 text-xs text-slate-600">
                <li>Total compute: 10M × 0.15 s × 0.5 GB = <strong>750,000 GB-s</strong></li>
                <li>After free tier: 9M billable requests ($1.80) + 350,000 billable GB-s</li>
                <li><strong>x86 total:</strong> $1.80 + $5.83 = <strong>$7.63 / mo</strong></li>
                <li><strong>Arm64 total:</strong> $1.80 + $4.67 = <strong>$6.47 / mo</strong></li>
              </ul>
            </div>
            <div className="p-4 rounded-xl bg-white border border-slate-200 space-y-2">
              <h3 className="font-semibold text-slate-900">Example 2: High-Traffic Webhook (100M reqs, 1 GB, 250 ms)</h3>
              <ul className="list-disc pl-5 space-y-1 text-xs text-slate-600">
                <li>Total compute: 100M × 0.25 s × 1.0 GB = <strong>25,000,000 GB-s</strong></li>
                <li>After free tier: 99M billable requests ($19.80) + 24.6M billable GB-s</li>
                <li><strong>x86 total:</strong> $19.80 + $410.00 = <strong>$429.80 / mo</strong></li>
                <li><strong>Arm64 total:</strong> $19.80 + $328.00 = <strong>$347.80 / mo</strong> (saves $82/mo)</li>
              </ul>
            </div>
          </div>
        </section>

        {/* Hidden Costs & Optimization */}
        <section className="space-y-3">
          <h2 className="text-xl font-bold text-slate-900">
            3 Hidden Costs That Catch Teams Off Guard
          </h2>
          <ul className="list-disc pl-5 space-y-2">
            <li>
              <strong>API Gateway often costs more than Lambda:</strong> HTTP APIs cost $1.00 per million requests and
              REST APIs cost $3.50 per million — up to 17× Lambda&apos;s own request fee. Consider Lambda Function URLs
              (free) or an ALB for high-volume endpoints.
            </li>
            <li>
              <strong>VPC NAT Gateway charges:</strong> Putting a Lambda inside a private subnet to call external APIs
              or S3 routes traffic through a NAT Gateway ($0.045/GB + $32/mo per AZ). Use our{" "}
              <Link href="/tools/aws-nat-gateway-cost-auditor" className="text-blue-600 hover:underline font-medium">
                AWS NAT Gateway Cost Auditor
              </Link>{" "}
              to catch S3 Gateway Endpoint traps.
            </li>
            <li>
              <strong>High-concurrency web apps vs. containers:</strong> Lambda runs 1 request per execution
              environment, so I/O-bound APIs pay for idle wait time. Comparing against containers? Try our{" "}
              <Link href="/tools/cloud-run-vs-lambda-cost" className="text-blue-600 hover:underline font-medium">
                Cloud Run vs AWS Lambda Pricing Calculator
              </Link>{" "}
              to model multi-request concurrency.
            </li>
          </ul>
        </section>

        {/* FAQs */}
        <section className="space-y-4">
          <h2 className="text-xl font-bold text-slate-900">Frequently Asked Questions</h2>
          <div className="space-y-3">
            {faqs.map((faq) => (
              <div key={faq.question} className="p-4 rounded-xl bg-white border border-slate-200">
                <h3 className="font-semibold text-slate-900 mb-1.5">{faq.question}</h3>
                <p className="text-slate-600 text-xs leading-relaxed">{faq.answer}</p>
              </div>
            ))}
          </div>
        </section>

        <div className="pt-4 border-t border-slate-200 text-xs text-slate-500">
          <strong className="text-slate-700">Official Pricing References:</strong>{" "}
          <a
            href="https://aws.amazon.com/lambda/pricing/"
            target="_blank"
            rel="noopener noreferrer"
            className="text-blue-600 hover:underline"
          >
            AWS Lambda Pricing
          </a>{" "}
          &middot;{" "}
          <a
            href="https://aws.amazon.com/api-gateway/pricing/"
            target="_blank"
            rel="noopener noreferrer"
            className="text-blue-600 hover:underline"
          >
            AWS API Gateway Pricing
          </a>
        </div>
      </article>
    </ToolShell>
  );
}
