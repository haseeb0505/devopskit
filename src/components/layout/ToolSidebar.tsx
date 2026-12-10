"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronRight } from "lucide-react";
import { categories, toolHref, toolsByCategory } from "@/config/tools";
import { SIMULATORS, simulatorHref } from "@/config/simulators";

const sections = [
  { category: categories.ai.label, items: toolsByCategory("ai") },
  { category: categories.cloud.label, items: toolsByCategory("cloud") },
  { category: categories.dev.label, items: toolsByCategory("dev") },
];

export default function ToolSidebar() {
  const pathname = usePathname();

  return (
    <aside className="hidden lg:flex flex-col w-56 xl:w-60 shrink-0">
      <div className="sticky top-20 flex flex-col gap-5 max-h-[calc(100vh-6rem)] overflow-y-auto pr-1 pb-6">
        <Link
          href="/"
          className="flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-900 transition-colors group"
        >
          <ChevronRight className="h-3 w-3 rotate-180 group-hover:-translate-x-0.5 transition-transform" />
          All Tools
        </Link>

        {/* Live Simulators */}
        <div>
          <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400 mb-1.5 px-2">
            Simulators
          </p>
          <ul className="flex flex-col gap-0.5">
            {SIMULATORS.map((sim) => {
              const Icon = sim.icon;
              const href = simulatorHref(sim.slug);
              const isActive = pathname === href;
              return (
                <li key={sim.slug}>
                  <Link
                    href={href}
                    className={`flex items-center gap-2 px-2 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                      isActive
                        ? "bg-slate-900 text-white"
                        : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
                    }`}
                  >
                    <Icon className={`h-3.5 w-3.5 shrink-0 ${isActive ? "text-blue-400" : "text-slate-400"}`} />
                    <span className="truncate">{sim.short}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>

        {/* Calculators */}
        {sections.map((section) => (
          <div key={section.category}>
            <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400 mb-1.5 px-2">
              {section.category}
            </p>
            <ul className="flex flex-col gap-0.5">
              {section.items.map((tool) => {
                const Icon = tool.icon;
                const href = toolHref(tool.slug);
                const isActive = pathname === href;
                return (
                  <li key={tool.slug}>
                    <Link
                      href={href}
                      className={`flex items-center gap-2 px-2 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                        isActive
                          ? "bg-slate-900 text-white"
                          : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
                      }`}
                    >
                      <Icon className={`h-3.5 w-3.5 shrink-0 ${isActive ? "text-blue-400" : "text-slate-400"}`} />
                      <span className="truncate">{tool.short}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>
    </aside>
  );
}
