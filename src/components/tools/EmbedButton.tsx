"use client";

import { useState } from "react";
import { Check, Code2 } from "lucide-react";
import { buildEmbedSnippet } from "@/config/embeds";

export default function EmbedButton({ slug }: { slug: string }) {
  const [copied, setCopied] = useState(false);
  const snippet = buildEmbedSnippet(slug);
  if (!snippet) return null;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(snippet);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // fallback
    }
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold transition-colors shadow-2xs"
      title="Copy ad-free iframe embed snippet for your blog or docs"
    >
      {copied ? (
        <Check className="h-3.5 w-3.5 text-emerald-600" />
      ) : (
        <Code2 className="h-3.5 w-3.5 text-slate-500" />
      )}
      <span>{copied ? "Embed Code Copied!" : "Embed This Simulator"}</span>
    </button>
  );
}
