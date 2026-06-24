"use client";

import katex from "katex";
import { useMemo } from "react";

interface KatexContentProps {
  content: string;
  className?: string;
}

function renderSegment(segment: string, isMath: boolean): string {
  if (!isMath) {
    return segment
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/\n/g, "<br />");
  }

  try {
    return katex.renderToString(segment, {
      displayMode: false,
      throwOnError: false,
      strict: "ignore",
      trust: false,
    });
  } catch {
    return segment;
  }
}

export function KatexContent({ content, className = "" }: KatexContentProps) {
  const html = useMemo(() => {
    if (!content.trim()) return "";

    const parts = content.split(/(\$[^$]+\$)/g);
    return parts
      .map((part) => {
        if (part.startsWith("$") && part.endsWith("$") && part.length > 2) {
          return renderSegment(part.slice(1, -1), true);
        }
        return renderSegment(part, false);
      })
      .join("");
  }, [content]);

  if (!html) {
    return <span className={className}>—</span>;
  }

  return (
    <span
      className={className}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}