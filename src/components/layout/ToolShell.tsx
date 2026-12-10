import Link from "next/link";
import { ArrowRight, ChevronRight, Play } from "lucide-react";
import ToolSidebar from "./ToolSidebar";
import RelatedTools from "./RelatedTools";
import GeoAnswerBox from "@/components/tools/GeoAnswerBox";
import { getTool } from "@/config/tools";
import { SIMULATORS, simulatorHref } from "@/config/simulators";

interface BreadcrumbItem {
  name: string;
  href?: string;
}

interface ToolShellProps {
  /** Tool slug from src/config/tools.ts; enables the Related tools block */
  slug?: string;
  title: string;
  description: string;
  category: "AI & LLM" | "Cloud FinOps" | "Developer Utilities";
  categoryHref: string;
  badge?: string;
  breadcrumbs?: BreadcrumbItem[];
  children: React.ReactNode;
}

export default function ToolShell({
  slug,
  title,
  description,
  category,
  categoryHref,
  badge = "Client-Side Tool",
  children,
}: ToolShellProps) {
  const pairedSimSlug = slug ? getTool(slug)?.simulatorSlug : undefined;
  const pairedSim = pairedSimSlug ? SIMULATORS.find((s) => s.slug === pairedSimSlug) : undefined;

  return (
    <div className="py-8 sm:py-12 bg-slate-50 min-h-screen">
      <div className="max-w-[1536px] mx-auto px-4 sm:px-6 lg:px-8">
        {/* Two-column layout: sidebar + main */}
        <div className="flex gap-8 xl:gap-10">
          {/* ── Left Sidebar ── */}
          <ToolSidebar />

          {/* ── Main Content ── */}
          <div className="flex-1 min-w-0">
            {/* Breadcrumb */}
            <nav className="flex items-center gap-2 text-xs text-slate-500 mb-6 font-mono">
              <Link href="/" className="hover:text-blue-600 transition-colors">
                Home
              </Link>
              <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
              <Link
                href={categoryHref}
                className="hover:text-blue-600 transition-colors"
              >
                {category}
              </Link>
              <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
              <span className="text-slate-800 font-medium truncate max-w-[200px] sm:max-w-none">
                {title}
              </span>
            </nav>

            {/* Tool Header */}
            <div className="mb-8 border-b border-slate-200 pb-6">
              <p className="text-xs font-mono font-semibold uppercase tracking-widest text-blue-600 mb-2">
                {category} · {badge}
              </p>
              <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-slate-900 tracking-tight mb-2.5">
                {title}
              </h1>
              <p className="text-base text-slate-600 max-w-3xl leading-relaxed">
                {description}
              </p>

              {pairedSim && (
                <div className="mt-4">
                  <Link
                    href={simulatorHref(pairedSim.slug)}
                    className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-slate-900 hover:bg-blue-600 text-white text-xs font-semibold transition-colors"
                  >
                    <Play className="h-3 w-3" />
                    <span>Watch it live: {pairedSim.title} Simulator</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              )}
            </div>

            {/* Main Content Area */}
            {children}

            {slug && <GeoAnswerBox slug={slug} />}

            {slug && <RelatedTools slug={slug} />}
          </div>
        </div>
      </div>
    </div>
  );
}
