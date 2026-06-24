"use client";

import katex from "katex";
import { useMemo } from "react";

interface KatexPreviewProps {
  content: string;
  displayMode?: boolean;
  className?: string;
}

export function KatexPreview({
  content,
  displayMode = false,
  className = "",
}: KatexPreviewProps) {
  const html = useMemo(() => {
    if (!content.trim()) return "";

    try {
      return katex.renderToString(content, {
        displayMode,
        throwOnError: false,
        strict: "ignore",
        trust: false,
      });
    } catch {
      return content;
    }
  }, [content, displayMode]);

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