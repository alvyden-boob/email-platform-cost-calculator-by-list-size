import type { ReactNode } from "react";

// Approved copy bodies carry a few markdown links ([label](href)). This renders
// exactly those - no other markdown, no re-writing - and marks off-site links
// so they open safely.

const LINK_RE = /\[([^\]]+)\]\(([^)]+)\)/g;

export function renderRich(text: string): ReactNode[] {
  const parts: ReactNode[] = [];
  let last = 0;
  let key = 0;
  let match: RegExpExecArray | null;
  LINK_RE.lastIndex = 0;
  while ((match = LINK_RE.exec(text)) !== null) {
    if (match.index > last) parts.push(text.slice(last, match.index));
    const [, label, href] = match;
    const external = /^https?:\/\//.test(href);
    parts.push(
      <a
        key={key++}
        href={href}
        {...(external ? { target: "_blank", rel: "nofollow sponsored noopener" } : {})}
      >
        {label}
      </a>,
    );
    last = match.index + match[0].length;
  }
  if (last < text.length) parts.push(text.slice(last));
  return parts;
}

// Splits a body of plain approved sentences into paragraphs at sentence ends,
// keeping every word, so a long aside reads as three short lines instead of
// one nine-line block. Only splits ". " followed by a capital or "[".
export function splitSentences(text: string): string[] {
  const out: string[] = [];
  let start = 0;
  for (let i = 0; i < text.length - 2; i++) {
    const ch = text[i];
    const next = text[i + 1];
    const after = text[i + 2];
    const startsWord = after !== after.toLowerCase() && after === after.toUpperCase();
    if ((ch === "." || ch === "!" || ch === "?") && next === " " && startsWord) {
      out.push(text.slice(start, i + 1));
      start = i + 2;
    }
  }
  out.push(text.slice(start));
  return out.filter((s) => s.trim() !== "");
}
