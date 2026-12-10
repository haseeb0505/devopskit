import type { Metadata } from "next";
import Link from "next/link";
import { siteConfig } from "@/config/site";
import { generatePageMetadata } from "@/lib/seo";
import ContactForm from "@/components/contact/ContactForm";
import { Mail, Clock, MessageSquare } from "lucide-react";

export const metadata: Metadata = generatePageMetadata(
  "Contact Us & Rate Card Inquiries",
  "Contact the DevOpsKit engineering team to report cloud or LLM pricing updates, suggest a new FinOps calculator, or flag a formula bug.",
  "/contact"
);

export default function ContactPage() {
  return (
    <div className="py-12 sm:py-16 bg-slate-50 min-h-screen">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        <div className="border-b border-slate-200 pb-8">
          <span className="px-3 py-1 rounded-full text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-200 font-mono mb-4 inline-block shadow-2xs">
            Support &amp; Feedback
          </span>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight mb-4">
            Contact the DevOpsKit Team
          </h1>
          <p className="text-base text-slate-600 leading-relaxed">
            Whether you noticed an updated rate card from a cloud or AI vendor,
            have a suggestion for a new FinOps calculator or simulator, or spotted
            a formula edge case, we review every technical inquiry directly.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="p-6 rounded-2xl border border-slate-200 bg-white shadow-sm space-y-3">
            <div className="h-10 w-10 rounded-xl bg-blue-50 border border-blue-200 flex items-center justify-center text-blue-600 shadow-2xs">
              <Mail className="h-5 w-5" />
            </div>
            <h2 className="text-lg font-bold text-slate-900">Direct Email</h2>
            <p className="text-xs text-slate-500">
              Reach our engineering maintainers directly at:
            </p>
            <a
              href={`mailto:${siteConfig.contactEmail}`}
              className="text-blue-600 hover:text-blue-700 font-mono text-sm underline block font-semibold"
            >
              {siteConfig.contactEmail}
            </a>
          </div>

          <div className="p-6 rounded-2xl border border-slate-200 bg-white shadow-sm space-y-3">
            <div className="h-10 w-10 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-600 shadow-2xs">
              <Clock className="h-5 w-5" />
            </div>
            <h2 className="text-lg font-bold text-slate-900">Response SLA</h2>
            <p className="text-xs text-slate-500">
              All messages are triaged by practicing infrastructure engineers.
            </p>
            <p className="text-sm font-semibold text-slate-800">
              Within 24–48 business hours for verified rate-card updates and bug reports.
            </p>
          </div>
        </div>

        <ContactForm />

        <div className="space-y-4 text-sm text-slate-700 leading-relaxed bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
          <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <MessageSquare className="h-4 w-4 text-blue-600" />
            Guidelines for Pricing Rate-Card Updates
          </h2>
          <p>
            Cloud hyperscalers and AI labs adjust pricing tiers and model rates
            frequently. To help us verify and ship updates quickly, please include:
          </p>
          <ul className="list-disc pl-5 space-y-1.5 text-xs text-slate-600">
            <li>The official documentation URL from the cloud or AI provider.</li>
            <li>The specific tier, model ID, or region affected (e.g., us-east-1 vs us-central1).</li>
            <li>The effective date of the new pricing schedule.</li>
          </ul>
          <p className="text-xs text-slate-500 pt-2 border-t border-slate-100">
            Learn more about how we source and validate public rate cards on our{" "}
            <Link href="/about#methodology" className="text-blue-600 hover:underline">
              Methodology &amp; Editorial Policy
            </Link>{" "}
            page.
          </p>
        </div>
      </div>
    </div>
  );
}
