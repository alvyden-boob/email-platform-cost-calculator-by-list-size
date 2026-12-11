// /contact/ — the working message form where the eye lands, with what to
// write beside it and what the site cannot help with as the aside. The
// form posts to the site's own Worker and the status line says whether the
// message was stored.
import type { ReactNode } from "react";

import { Points, Section } from "@/components/Layout";
import { SiteFooter, SiteHeader } from "@/components/site/SiteChrome";
import ContactForm from "./ContactForm";
import { renderInline } from "@/lib/markdown-lite";
import { uiStringsFor } from "@/lib/ui-strings";
import type { PageContent, PageSection } from "@/lib/content";
import type { SiteConfig } from "@/lib/site-config";

type ContactPageProps = {
  content: PageContent;
  config: SiteConfig;
  route?: unknown;
};

const paras = (text: string | undefined | null): ReactNode[] =>
  (text ?? "")
    .split(/\n{2,}/)
    .filter(Boolean)
    .map((para, index) => <p key={index}>{renderInline(para)}</p>);

const pointItems = (
  entries: Array<{ title?: string; body?: string }> | undefined,
): Parameters<typeof Points>[0]["items"] =>
  (entries ?? []).map((entry, index) => ({
    title: entry.title,
    text: renderInline(entry.body ?? ""),
    key: `${index}`,
  }));

export default function ContactPage({ content, config }: ContactPageProps) {
  const t = uiStringsFor(config.language);
  const sections = content.sections ?? [];
  const whatToWrite = sections.find((section) => section.id === "what-to-write");
  const cannotHelp = sections.find((section) => section.id === "what-we-cannot-help");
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
                <a key={cta.label} className="ss-primary" href={cta.href}>
                  {cta.label}
                </a>
              ))}
            </div>
          ) : null}
        </header>
        <Section id="write" title={t.contactFormTitle}>
          <div className="split-row">
            <ContactForm strings={t} />
            {cannotHelp ? (
              <aside id={cannotHelp.id}>
                <h3 className="aside-heading">{cannotHelp.title}</h3>
                {paras(cannotHelp.body)}
              </aside>
            ) : null}
          </div>
        </Section>
        {whatToWrite ? (
          <Section id={whatToWrite.id} title={whatToWrite.title}>
            {paras(whatToWrite.body)}
            <Points items={pointItems(whatToWrite.items)} />
          </Section>
        ) : null}
      </main>
      <SiteFooter config={config} />
    </>
  );
}
