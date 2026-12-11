// /account/ — where the saved comparisons live. The page's instrument is
// the visitor's real browser-stored list: it loads, deletes, exports and
// imports, with the persistence note beside it. No plan, quota or sign-in
// anywhere (owner decision 2026-12-09/12-10).
import type { ReactNode } from "react";

import { Points, Section } from "@/components/Layout";
import { SiteFooter, SiteHeader } from "@/components/site/SiteChrome";
import SavedComparisons from "./SavedComparisons";
import { renderInline } from "@/lib/markdown-lite";
import { uiStringsFor } from "@/lib/ui-strings";
import type { PageContent, PageSection } from "@/lib/content";
import type { SiteConfig } from "@/lib/site-config";

type AccountPageProps = {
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

export default function AccountPage({ content, config }: AccountPageProps) {
  const t = uiStringsFor(config.language);
  const sections = content.sections ?? [];
  const manage = sections.find((section) => section.id === "manage");
  const browserFree = sections.find((section) => section.id === "browser-free");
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
        <Section id="saved-list" title={t.savedComparisonsTitle}>
          <div className="split-row">
            <SavedComparisons strings={t} />
            <aside>
              <p className="alert-info">{t.savesPersistNote}</p>
              <p className="alert-info">{t.savesLoadNote}</p>
            </aside>
          </div>
        </Section>
        {manage ? (
          <Section id={manage.id} title={manage.title}>
            {paras(manage.body)}
            <Points items={pointItems(manage.items)} />
          </Section>
        ) : null}
        {browserFree ? (
          <Section id={browserFree.id} title={browserFree.title}>
            {paras(browserFree.body)}
          </Section>
        ) : null}
      </main>
      <SiteFooter config={config} />
    </>
  );
}
