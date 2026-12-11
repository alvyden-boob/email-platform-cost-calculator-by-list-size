// Markdown-lite for the approved copy: inline links, bold, inline code.
// Vendor links (http) carry rel="nofollow sponsored noopener" per the site's
// affiliate funding rule (P31); internal links stay plain. Section bodies are
// split into <p> elements by the pages themselves so the kit's reading-column
// measure sees real paragraphs.
import type { ReactNode } from "react";

const TOKEN = /\[([^\]]+)\]\(([^)\s]+)\)|\*\*([^*]+)\*\*|`([^`]+)`/g;

export function renderInline(text: string): ReactNode[] {
  const out: ReactNode[] = [];
  let last = 0;
  let key = 0;
  let match: RegExpExecArray | null;
  TOKEN.lastIndex = 0;
  while ((match = TOKEN.exec(text))) {
    if (match.index > last) out.push(text.slice(last, match.index));
    if (match[1]) {
      const href = match[2];
      if (/^https?:\/\//i.test(href)) {
        out.push(
          <a key={key++} href={href} target="_blank" rel="nofollow sponsored noopener">
            {match[1]}
          </a>,
        );
      } else {
        out.push(
          <a key={key++} href={href}>
            {match[1]}
          </a>,
        );
      }
    } else if (match[3]) {
      out.push(<strong key={key++}>{match[3]}</strong>);
    } else if (match[4]) {
      out.push(<code key={key++}>{match[4]}</code>);
    }
    last = TOKEN.lastIndex;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}
