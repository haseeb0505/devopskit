"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Search, X } from "lucide-react";
import { tools, toolHref } from "@/config/tools";
import { SIMULATORS, simulatorHref } from "@/config/simulators";

type FilterTab = "all" | "simulators" | "ai" | "cloud" | "dev";

interface CatalogItem {
  id: string;
  href: string;
  title: string;
  description: string;
  eyebrow: string;
  meta: string;
  tab: Exclude<FilterTab, "all">;
  isSimulator?: boolean;
  icon: React.ComponentType<{ className?: string }>;
}

const ALL_ITEMS: CatalogItem[] = [
  ...SIMULATORS.map((s) => ({
    id: `sim-${s.slug}`,
    href: simulatorHref(s.slug),
    title: s.title,
    description: s.description,
    eyebrow: `Simulator · ${s.category}`,
    meta: s.billMetric,
    tab: "simulators" as const,
    isSimulator: true,
    icon: s.icon,
  })),
  ...tools.map((t) => ({
    id: `tool-${t.slug}`,
    href: toolHref(t.slug),
    title: t.title,
    description: t.description,
    eyebrow: t.category === "ai" ? "AI & LLM" : t.category === "cloud" ? "Cloud FinOps" : "Dev Utility",
    meta: t.highlight,
    tab: t.category,
    icon: t.icon,
  })),
];

const HASH_TO_TAB: Record<string, FilterTab> = {
  "#ai-calculators": "ai",
  "#cloud-finops": "cloud",
  "#developer-utilities": "dev",
  "#simulators": "simulators",
};

export default function HomeCatalog() {
  const [activeTab, setActiveTab] = useState<FilterTab>("all");
  const [query, setQuery] = useState("");

  useEffect(() => {
    const syncHash = () => {
      const matched = HASH_TO_TAB[window.location.hash];
      if (matched) setActiveTab(matched);
    };
    syncHash();
    window.addEventListener("hashchange", syncHash);
    return () => window.removeEventListener("hashchange", syncHash);
  }, []);

  const tabs: { id: FilterTab; label: string; count: number }[] = [
    { id: "all", label: "All", count: ALL_ITEMS.length },
    { id: "simulators", label: "Simulators", count: SIMULATORS.length },
    { id: "ai", label: "AI & LLM", count: tools.filter((t) => t.category === "ai").length },
    { id: "cloud", label: "Cloud FinOps", count: tools.filter((t) => t.category === "cloud").length },
    { id: "dev", label: "Dev Utilities", count: tools.filter((t) => t.category === "dev").length },
  ];

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return ALL_ITEMS.filter((item) => {
      if (activeTab !== "all" && item.tab !== activeTab) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.eyebrow.toLowerCase().includes(q) ||
        item.meta.toLowerCase().includes(q)
      );
    });
  }, [activeTab, query]);

  return (
    <section id="catalog" className="relative scroll-mt-20 space-y-6">
      <div className="h-0 !mt-0" aria-hidden="true">
        <div id="ai-calculators" className="scroll-mt-24" />
        <div id="cloud-finops" className="scroll-mt-24" />
        <div id="developer-utilities" className="scroll-mt-24" />
      </div>
      <h2 className="sr-only">Interactive Simulators &amp; Cloud FinOps Calculators</h2>
      {/* Unified Filter & Search Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-slate-200">
        <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="Filter tools by category">
          {tabs.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(tab.id)}
                className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors cursor-pointer ${
                  active
                    ? "bg-slate-900 text-white"
                    : "bg-white text-slate-600 border border-slate-200 hover:border-slate-300 hover:text-slate-900"
                }`}
              >
                {tab.label}
                <span className={`ml-1.5 font-mono text-[11px] ${active ? "text-slate-300" : "text-slate-400"}`}>
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>

        <div className="relative w-full md:w-72">
          <label htmlFor="catalog-search" className="sr-only">
            Filter simulators and calculators
          </label>
          <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            id="catalog-search"
            name="q"
            type="search"
            aria-label="Filter simulators and calculators"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter: lambda, vllm, nat, k8s..."
            className="w-full pl-9 pr-8 py-2 rounded-lg bg-white border border-slate-200 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              aria-label="Clear filter"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Uniform 3-Column Editorial Grid */}
      {filtered.length === 0 ? (
        <div className="py-12 text-center bg-white rounded-xl border border-slate-200 text-sm text-slate-500">
          No tools match <strong className="text-slate-800">&ldquo;{query}&rdquo;</strong>. Try searching{" "}
          <button type="button" onClick={() => setQuery("")} className="text-blue-600 hover:underline font-medium">
            all tools
          </button>
          .
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.id}
                href={item.href}
                className="group p-5 rounded-xl border border-slate-200 bg-white hover:border-slate-400 hover:shadow-sm transition-all flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <div className="flex items-center gap-2 text-[11px] font-mono font-medium text-slate-500 uppercase tracking-wider">
                      <Icon className="h-3.5 w-3.5 text-slate-500 group-hover:text-blue-600 transition-colors" />
                      <span>{item.eyebrow}</span>
                    </div>
                    {item.isSimulator && (
                      <span className="text-[10px] font-mono font-semibold px-1.5 py-0.5 rounded bg-slate-900 text-white">
                        LIVE SIM
                      </span>
                    )}
                  </div>
                  <h3 className="text-base font-bold text-slate-900 group-hover:text-blue-600 transition-colors mb-1.5">
                    {item.title}
                  </h3>
                  <p className="text-xs text-slate-600 leading-relaxed line-clamp-2 mb-4">
                    {item.description}
                  </p>
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                  <span className="font-mono text-[11px] text-slate-500 truncate pr-2">{item.meta}</span>
                  <span className="inline-flex items-center gap-1 font-semibold text-blue-600 shrink-0">
                    Open <span aria-hidden="true" className="inline-block group-hover:translate-x-0.5 transition-transform">&rarr;</span>
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </section>
  );
}
