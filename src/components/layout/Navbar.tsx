"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { siteConfig } from "@/config/site";
import { Terminal, Cpu, Cloud, ChevronDown, Menu, X } from "lucide-react";
import { toolHref, toolsByCategory } from "@/config/tools";

export default function Navbar() {
  const pathname = usePathname();
  const [toolsOpen, setToolsOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setToolsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  if (pathname?.startsWith("/embed")) return null;

  const toolCategories = [
    { name: "AI & LLM", icon: Cpu, tools: toolsByCategory("ai") },
    { name: "Cloud FinOps", icon: Cloud, tools: toolsByCategory("cloud") },
    { name: "Dev Utilities", icon: Terminal, tools: toolsByCategory("dev") },
  ];

  const isActive = (prefix: string) => pathname === prefix || pathname?.startsWith(`${prefix}/`);

  return (
    <header className="sticky top-0 z-50 w-full border-b border-slate-200 bg-white/95 backdrop-blur-md">
      <div className="max-w-7xl mx-auto flex h-16 items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* Brand */}
        <Link href="/" className="flex items-center gap-2.5 group">
          <div className="h-8 w-8 rounded-lg bg-slate-900 flex items-center justify-center text-white group-hover:bg-blue-600 transition-colors">
            <Terminal className="h-4 w-4" />
          </div>
          <span className="font-bold text-base tracking-tight text-slate-900">
            {siteConfig.shortName}
          </span>
        </Link>

        {/* Clean 4-item Desktop Nav */}
        <nav className="hidden md:flex items-center gap-1 text-sm font-medium">
          <Link
            href="/simulators"
            className={`px-3 py-1.5 rounded-lg transition-colors ${
              isActive("/simulators")
                ? "bg-slate-100 text-slate-900 font-semibold"
                : "text-slate-600 hover:text-slate-900 hover:bg-slate-50"
            }`}
          >
            Simulators
          </Link>

          <div className="relative" ref={dropdownRef}>
            <button
              type="button"
              onClick={() => setToolsOpen(!toolsOpen)}
              onMouseEnter={() => setToolsOpen(true)}
              className={`flex items-center gap-1 px-3 py-1.5 rounded-lg transition-colors cursor-pointer ${
                isActive("/tools") || toolsOpen
                  ? "bg-slate-100 text-slate-900 font-semibold"
                  : "text-slate-600 hover:text-slate-900 hover:bg-slate-50"
              }`}
              aria-expanded={toolsOpen}
            >
              <span>Calculators</span>
              <ChevronDown
                className={`h-3.5 w-3.5 text-slate-400 transition-transform duration-150 ${
                  toolsOpen ? "rotate-180" : ""
                }`}
              />
            </button>

            {toolsOpen && (
              <div
                onMouseLeave={() => setToolsOpen(false)}
                className="absolute left-1/2 -translate-x-1/2 mt-2 w-[780px] rounded-xl bg-white border border-slate-200 shadow-lg p-5 grid grid-cols-3 gap-6 z-50 max-h-[82vh] overflow-y-auto"
              >
                {toolCategories.map((category) => (
                  <div key={category.name} className="space-y-2.5">
                    <div className="flex items-center gap-1.5 pb-2 border-b border-slate-100">
                      <category.icon className="h-3.5 w-3.5 text-slate-500" />
                      <h4 className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider font-mono">
                        {category.name}
                      </h4>
                    </div>
                    <ul className="space-y-0.5">
                      {category.tools.map((tool) => (
                        <li key={tool.slug}>
                          <Link
                            href={toolHref(tool.slug)}
                            onClick={() => setToolsOpen(false)}
                            className="block px-2 py-1.5 rounded-md hover:bg-slate-50 transition-colors"
                          >
                            <div className="text-xs font-medium text-slate-900 hover:text-blue-600">
                              {tool.title}
                            </div>
                            <div className="text-[11px] text-slate-500 line-clamp-1">
                              {tool.tagline}
                            </div>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            )}
          </div>

          <Link
            href="/vram"
            className={`px-3 py-1.5 rounded-lg transition-colors ${
              isActive("/vram")
                ? "bg-slate-100 text-slate-900 font-semibold"
                : "text-slate-600 hover:text-slate-900 hover:bg-slate-50"
            }`}
          >
            VRAM Guides
          </Link>

          <Link
            href="/blog"
            className={`px-3 py-1.5 rounded-lg transition-colors ${
              isActive("/blog")
                ? "bg-slate-100 text-slate-900 font-semibold"
                : "text-slate-600 hover:text-slate-900 hover:bg-slate-50"
            }`}
          >
            Blog
          </Link>

          <Link
            href="/about"
            className={`px-3 py-1.5 rounded-lg transition-colors ${
              isActive("/about")
                ? "bg-slate-100 text-slate-900 font-semibold"
                : "text-slate-600 hover:text-slate-900 hover:bg-slate-50"
            }`}
          >
            About
          </Link>
        </nav>

        {/* Right: Subtle CTA + Mobile Menu Button */}
        <div className="flex items-center gap-2">
          <Link
            href="/simulators"
            className="hidden sm:inline-flex items-center px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-blue-600 text-white text-xs font-semibold transition-colors"
          >
            Open Simulators
          </Link>
          <button
            type="button"
            onClick={() => setMobileOpen((o) => !o)}
            className="md:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100"
            aria-label="Toggle navigation menu"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div className="md:hidden border-t border-slate-200 bg-white px-4 py-4 space-y-2 text-sm">
          {[
            { label: "Simulators", href: "/simulators" },
            { label: "All Calculators", href: "/#catalog" },
            { label: "VRAM Guides (12×8)", href: "/vram" },
            { label: "Engineering Blog", href: "/blog" },
            { label: "About", href: "/about" },
          ].map((item) => (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileOpen(false)}
              className="block px-3 py-2 rounded-lg font-medium text-slate-700 hover:bg-slate-50 hover:text-slate-900"
            >
              {item.label}
            </Link>
          ))}
        </div>
      )}
    </header>
  );
}
