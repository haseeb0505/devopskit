import React from "react";

const INLINE_TOKEN_RE = /(\*\*[^*]+\*\*|`[^`]+`)/g;

/**
 * Safely renders inline Markdown (`**bold**` and `` `code` ``) into React elements
 * without dangerouslySetInnerHTML.
 */
export default function RichText({ text }: { text: string }) {
  const parts = text.split(INLINE_TOKEN_RE);

  return (
    <>
      {parts.map((part, idx) => {
        if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
          return (
            <strong key={idx} className="font-semibold text-slate-900">
              {part.slice(2, -2)}
            </strong>
          );
        }
        if (part.startsWith("`") && part.endsWith("`") && part.length > 2) {
          return (
            <code
              key={idx}
              className="px-1.5 py-0.5 rounded bg-slate-100 border border-slate-200/80 font-mono text-[0.88em] text-slate-800"
            >
              {part.slice(1, -1)}
            </code>
          );
        }
        return <React.Fragment key={idx}>{part}</React.Fragment>;
      })}
    </>
  );
}
