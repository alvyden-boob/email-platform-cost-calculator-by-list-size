// The legal documents (privacy, terms, refund & billing policy, refund
// policy, cookie policy): one reading column under the site chrome — the
// document's own h1, lead and sections in the approved copy's order. These
// pages are not composed pages; the document is the page.
import type { ReactNode } from "react";

import { Section } from "@/components/Layout";
import { SiteFooter, SiteHeader } from "@/components/site/SiteChrome";
import { renderInline } from "@/lib/markdown-lite";
import type { PageContent, PageSection } from "@/lib/content";
import type { SiteConfig } from "@/lib/site-config";

type DocPageProps = {
  content: PageContent;
  config: SiteConfig;
  route?: unknown;
};

const paras = (text: string | undefined | null): ReactNode[] =>
  (text ?? "")
    .split(/\n{2,}/)
    .filter(Boolean)
    .map((para, index) => <p key={index}>{renderInline(para)}</p>);

function DocSection({ section }: { section: PageSection }) {
  const items = section.items ?? [];
  const steps = section.steps ?? [];
  return (
    <Section id={section.id} title={section.title}>
      {paras(section.body)}
      {items.length > 0 ? (
        <ul className="doc-list">
          {items.map((item, index) => (
            <li key={item.title ?? index}>
              {item.title ? <strong>{item.title}.</strong> : null}{" "}
              {renderInline(item.body ?? "")}
            </li>
          ))}
        </ul>
      ) : null}
      {steps.length > 0 ? (
        <ol className="doc-list">
          {steps.map((step, index) => (
            <li key={step.title ?? index}>
              <strong>{step.title}.</strong> {renderInline(step.body ?? "")}
            </li>
          ))}
        </ol>
      ) : null}
    </Section>
  );
}

export function LegalDocPage({ content, config }: DocPageProps) {
  const sections = content.sections ?? [];
  const ctas = content.ctas ?? [];
  return (
    <>
      <SiteHeader config={config} />
      <main id="main">
        <header className="doc-hero">
          <h1>{content.h1}</h1>
          <p className="doc-hero-lead">{renderInline(content.heroText ?? "")}</p>
          {ctas.length > 0 ? (
            <div className="closing-action doc-hero-ctas">
              {ctas.map((cta) => (
                <a
                  key={cta.label}
                  className={cta.primary ? "ss-primary" : "link-action"}
                  href={cta.href}
                >
                  {cta.label}
                </a>
              ))}
            </div>
          ) : null}
        </header>
        {sections.map((section) => (
          <DocSection section={section} key={section.id} />
        ))}
      </main>
      <SiteFooter config={config} />
    </>
  );
}

export default LegalDocPage;
