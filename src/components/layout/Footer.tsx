"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { siteConfig } from "@/config/site";
import { Shield } from "lucide-react";
import { toolHref, tools } from "@/config/tools";

export default function Footer() {
  const pathname = usePathname();
  if (pathname?.startsWith("/embed")) return null;
  const currentYear = new Date().getFullYear();

  return (
    <footer className="w-full border-t border-slate-200/90 bg-white text-slate-600 py-12 text-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-10">
          <div className="md:col-span-1 space-y-3">
            <div className="flex items-center gap-2">
              <span className="font-bold text-slate-900 text-base">
                {siteConfig.shortName}
              </span>
              <span className="text-[10px] px-1.5 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200 font-mono font-medium">
                v1.0
              </span>
            </div>
            <p className="text-xs text-slate-500 leading-relaxed">
              Transparent, client-side Cloud FinOps and AI token economics
              calculators. Calculate architecture costs instantly with no
              cookies and no personal data collection.
            </p>
          </div>

          <div>
            <h4 className="text-slate-900 font-semibold text-xs tracking-wider uppercase mb-3 font-mono">
              AI & LLM Tools
            </h4>
            <ul className="space-y-2 text-xs">
              {tools
                .filter((t) => t.category === "ai" && t.footer)
                .map((t) => (
                  <li key={t.slug}>
                    <Link href={toolHref(t.slug)} className="hover:text-blue-600 transition-colors">
                      {t.title}
                    </Link>
                  </li>
                ))}
            </ul>
          </div>

          <div>
            <h4 className="text-slate-900 font-semibold text-xs tracking-wider uppercase mb-3 font-mono">
              Cloud & FinOps
            </h4>
            <ul className="space-y-2 text-xs">
              {tools
                .filter((t) => t.category === "cloud" && t.footer)
                .map((t) => (
                  <li key={t.slug}>
                    <Link href={toolHref(t.slug)} className="hover:text-blue-600 transition-colors">
                      {t.title}
                    </Link>
                  </li>
                ))}
            </ul>
          </div>

          <div>
            <h4 className="text-slate-900 font-semibold text-xs tracking-wider uppercase mb-3 font-mono">
              Legal & Trust
            </h4>
            <ul className="space-y-2 text-xs">
              <li>
                <Link
                  href="/blog"
                  className="hover:text-blue-600 transition-colors"
                >
                  Engineering Blog
                </Link>
              </li>
              <li>
                <Link
                  href="/simulators"
                  className="hover:text-blue-600 transition-colors"
                >
                  Interactive Simulators
                </Link>
              </li>
              <li>
                <Link
                  href="/reports/2026-llm-cloud-pricing-index"
                  className="hover:text-blue-600 transition-colors"
                >
                  2026 Pricing Index Report
                </Link>
              </li>
              <li>
                <Link
                  href="/about"
                  className="hover:text-blue-600 transition-colors"
                >
                  About {siteConfig.shortName}
                </Link>
              </li>
              <li>
                <Link
                  href="/contact"
                  className="hover:text-blue-600 transition-colors"
                >
                  Contact & Feedback
                </Link>
              </li>
              <li>
                <Link
                  href="/privacy-policy"
                  className="hover:text-blue-600 transition-colors"
                >
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link
                  href="/terms"
                  className="hover:text-blue-600 transition-colors"
                >
                  Terms of Service & Disclaimer
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="pt-6 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs">
          <div className="flex items-center gap-2 text-slate-500">
            <Shield className="h-3.5 w-3.5 text-emerald-600" />
            <span>Zero server storage. No cookies, no personal data. Pure client-side calculations.</span>
          </div>
          <p className="text-slate-500">
            © {currentYear} {siteConfig.shortName}. All calculations are estimates based on public provider rate cards.
          </p>
        </div>
      </div>
    </footer>
  );
}
