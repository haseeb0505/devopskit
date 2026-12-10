import type { Metadata } from "next";
import { siteConfig } from "@/config/site";
import { generatePageMetadata } from "@/lib/seo";
import { Shield, Eye, Cookie, Lock, Globe, Scale } from "lucide-react";

export const metadata: Metadata = generatePageMetadata(
  "Privacy Policy & Cookie Disclosures",
  "Privacy Policy for DevOpsKit. Learn how our client-side calculators keep your inputs local, how Google AdSense cookies work, and your GDPR and CCPA/CPRA rights.",
  "/privacy-policy"
);

export default function PrivacyPolicyPage() {
  return (
    <div className="py-12 sm:py-16 bg-slate-50 min-h-screen">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="border-b border-slate-200 pb-8 mb-10">
          <span className="px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 font-mono mb-4 inline-block shadow-2xs">
            Last Updated: December 10, 2026
          </span>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight mb-4">
            Privacy Policy
          </h1>
          <p className="text-base text-slate-600 leading-relaxed">
            At {siteConfig.shortName} (accessible from {siteConfig.url}), protecting
            your operational data is foundational to how we build developer tools.
            This policy explains our client-side calculation architecture, how
            third-party advertising partners (such as Google AdSense) use cookies
            or local storage, and your privacy rights under GDPR and CCPA/CPRA.
          </p>
        </div>

        <div className="space-y-8 text-sm text-slate-700 leading-relaxed">
          <section className="space-y-3 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
            <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
              <Lock className="h-5 w-5 text-emerald-600" />
              1. 100% Client-Side Calculator Processing
            </h2>
            <p>
              Unlike web applications that submit form inputs to backend APIs for
              calculation and database storage,{" "}
              <strong className="text-slate-900">{siteConfig.shortName}</strong>{" "}
              is deployed as a static web application.
            </p>
            <p>
              When you enter infrastructure parameters—such as token counts, VPC
              egress volumes, Kubernetes pod specs, JSON payloads, or JWT tokens—all
              parsing and math execute exclusively inside your browser&apos;s local
              JavaScript runtime. We do not collect, log, transmit, or store any
              calculator inputs or decoded tokens on our servers.
            </p>
            <p>
              When you use a calculator&apos;s shareable URL feature, numeric slider
              parameters are encoded directly in your browser&apos;s query string
              strictly on your device so you can bookmark or share a scenario.
            </p>
          </section>

          <section className="space-y-3 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
            <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
              <Cookie className="h-5 w-5 text-blue-600" />
              2. Google AdSense &amp; Third-Party Advertising Cookies
            </h2>
            <p>
              To keep {siteConfig.shortName} free and accessible without paywalls or
              user accounts, we may display advertisements served by Google AdSense
              and certified third-party ad networks. While{" "}
              {siteConfig.shortName} itself does not set first-party tracking cookies
              or require user logins, third-party vendors—including Google—may use
              cookies, web beacons, or browser storage to serve and measure ads based
              on your visits to {siteConfig.domain} and other websites.
            </p>
            <ul className="list-disc pl-5 space-y-2 text-slate-600">
              <li>
                Learn how Google uses information from sites or apps that use its
                services at{" "}
                <a
                  href="https://policies.google.com/technologies/partner-sites"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-blue-600 hover:underline"
                >
                  policies.google.com/technologies/partner-sites
                </a>
                .
              </li>
              <li>
                Manage or opt out of personalized advertising from Google at{" "}
                <a
                  href="https://adssettings.google.com/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-blue-600 hover:underline"
                >
                  Google Ads Settings
                </a>
                .
              </li>
              <li>
                Opt out of interest-based advertising across participating third-party
                vendors via the Digital Advertising Alliance at{" "}
                <a
                  href="https://optout.aboutads.info/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-blue-600 hover:underline"
                >
                  optout.aboutads.info
                </a>{" "}
                or the Network Advertising Initiative at{" "}
                <a
                  href="https://optout.networkadvertising.org/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-blue-600 hover:underline"
                >
                  optout.networkadvertising.org
                </a>
                .
              </li>
            </ul>
          </section>

          <section className="space-y-3 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
            <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
              <Globe className="h-5 w-5 text-blue-600" />
              3. EEA, UK &amp; Switzerland Visitors (GDPR &amp; Consent)
            </h2>
            <p>
              If you visit {siteConfig.domain} from the European Economic Area (EEA),
              the United Kingdom, or Switzerland, advertising cookies and personalized
              ads are only used in accordance with applicable consent requirements
              (such as Google&apos;s certified Consent Management Platform under IAB
              TCF). You may grant, decline, or withdraw consent for non-essential
              advertising cookies at any time, and you may also restrict cookies
              directly through your browser settings.
            </p>
          </section>

          <section className="space-y-3 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
            <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
              <Scale className="h-5 w-5 text-indigo-600" />
              4. California Privacy Rights (CCPA / CPRA)
            </h2>
            <p>
              {siteConfig.shortName} does not sell personal information collected
              directly from you, nor do we maintain user accounts or profiles. Where
              third-party advertising partners collect pseudonymous identifiers for
              cross-context behavioral advertising, California residents have the
              right to opt out via{" "}
              <a
                href="https://adssettings.google.com/"
                target="_blank"
                rel="noopener noreferrer"
                className="text-blue-600 hover:underline"
              >
                Google Ads Settings
              </a>
              , industry opt-out tools listed above, or browser Global Privacy Control
              (GPC) signals where supported.
            </p>
          </section>

          <section className="space-y-3 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
            <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
              <Eye className="h-5 w-5 text-indigo-600" />
              5. Infrastructure Logs &amp; Privacy-First Analytics
            </h2>
            <p>
              Our hosting provider (Cloudflare Pages) processes standard edge
              connection metadata (such as IP address, user-agent, timestamp, and
              requested path) strictly for CDN delivery, TLS termination, and DDoS
              mitigation. If Cloudflare Web Analytics is enabled, it measures
              aggregate page-load performance without using cookies or cross-site
              fingerprinting.
            </p>
          </section>

          <section className="space-y-3 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
            <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
              <Shield className="h-5 w-5 text-purple-600" />
              6. External Documentation Links
            </h2>
            <p>
              Our calculators and guides link to official cloud and AI vendor
              documentation (AWS, Google Cloud, Microsoft Azure, Cloudflare, OpenAI,
              Anthropic, and DeepSeek). We are not responsible for the content or
              privacy practices of external websites.
            </p>
          </section>

          <section className="space-y-3 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
            <h2 className="text-xl font-bold text-slate-900">7. Contact Information</h2>
            <p>
              If you have questions about this Privacy Policy or wish to submit a
              privacy request, please contact us at{" "}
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
