"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronRight } from "lucide-react";
import { categories, toolHref, toolsByCategory } from "@/config/tools";

const sections = [
  { category: categories.ai.label, color: "blue", items: toolsByCategory("ai") },
  { category: categories.cloud.label, color: "violet", items: toolsByCategory("cloud") },
  { category: categories.dev.label, color: "emerald", items: toolsByCategory("dev") },
];

const colorMap: Record<string, { text: string; dot: string; activeBg: string; activeBorder: string }> = {
  blue: {
    text: "text-blue-700",
    dot: "bg-blue-400",
    activeBg: "bg-blue-50",
    activeBorder: "border-blue-500",
  },
  violet: {
    text: "text-violet-700",
    dot: "bg-violet-400",
    activeBg: "bg-violet-50",
    activeBorder: "border-violet-500",
  },
  emerald: {
    text: "text-emerald-700",
    dot: "bg-emerald-400",
    activeBg: "bg-emerald-50",
    activeBorder: "border-emerald-500",
  },
};

export default function ToolSidebar() {
  const pathname = usePathname();

  return (
    <aside className="hidden lg:flex flex-col w-56 xl:w-64 shrink-0">
      {/* Sticky container */}
      <div className="sticky top-6 flex flex-col gap-5 max-h-[calc(100vh-3rem)] overflow-y-auto pr-1 pb-6">
        {/* Back to all tools */}
        <Link
          href="/"
          className="flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-blue-600 transition-colors group"
        >
          <ChevronRight className="h-3 w-3 rotate-180 group-hover:-translate-x-0.5 transition-transform" />
          All Tools
        </Link>

        {sections.map((section) => {
          const colors = colorMap[section.color];
          return (
            <div key={section.category}>
              {/* Category label */}
              <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400 mb-2 px-1">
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
                        className={`flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs font-medium transition-all border ${
                          isActive
                            ? `${colors.activeBg} ${colors.text} ${colors.activeBorder} border`
                            : "text-slate-600 hover:text-slate-900 hover:bg-slate-100 border-transparent"
                        }`}
                      >
                        <Icon
                          className={`h-3.5 w-3.5 shrink-0 ${
                            isActive ? colors.text : "text-slate-400"
                          }`}
                        />
                        <span className="truncate">{tool.short}</span>
                        {isActive && (
                          <span
                            className={`ml-auto h-1.5 w-1.5 rounded-full shrink-0 ${colors.dot}`}
                          />
                        )}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}

        {/* Footer spacing */}
        <div className="mt-auto pt-2" />
      </div>
    </aside>
  );
}
