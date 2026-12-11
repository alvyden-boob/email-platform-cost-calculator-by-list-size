// /pricing/ — the honest pricing page: nothing to buy, funded by affiliate
// commissions. The brief bans plan cards, prices, checkout and sign-in
// wording; the free list sits beside the funding table (sticky aside) and
// the billing questions stay collapsed until opened.
import type { ReactNode } from "react";

import { Points, Section } from "@/components/Layout";
import { SiteFooter, SiteHeader } from "@/components/site/SiteChrome";
import { renderInline } from "@/lib/markdown-lite";
import { uiStringsFor } from "@/lib/ui-strings";
import type { PageContent, PageSection, PageTable } from "@/lib/content";
import type { SiteConfig } from "@/lib/site-config";

type PricingPageProps = {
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

function FundingTable({ table }: { table: PageTable }) {
  return (
    <figure className="ledger">
      <figcaption className="ledger__caption">{table.caption}</figcaption>
      <div className="table-scroll">
        <table className="data-table">
          <thead>
            <tr>
              {table.columns.map((column) => (
                <th key={column} scope="col">
                  {column}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {table.rows.map((row) => (
              <tr key={row.cells[0]}>
                <th scope="row">{row.cells[0]}</th>
                {row.cells.slice(1).map((cell, index) => (
                  <td key={index}>{cell}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </figure>
  );
}

export default function PricingPage({ content, config }: PricingPageProps) {
  const t = uiStringsFor(config.language);
  const sections = content.sections ?? [];
  const plans = sections.find((section) => section.id === "plans");
  const comparison = sections.find((section) => section.id === "comparison");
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
        {plans ? (
          <Section id="plans" title={plans.title}>
            <div className="split-row">
              <div>
                {paras(plans.body)}
                <Points items={pointItems(plans.items)} />
              </div>
              {comparison?.table ? (
                <aside className="pricing-aside">
                  <h3 className="aside-heading">{comparison.title}</h3>
                  <FundingTable table={comparison.table} />
                  {paras(comparison.body)}
                </aside>
              ) : null}
            </div>
          </Section>
        ) : null}
        <Section id="faq" title={t.faqTitle}>
          <div className="faq">
            {(content.faq ?? []).map((entry) => (
              <div className="faq-item" key={entry.question}>
                <h3>{entry.question}</h3>
                {paras(entry.answer)}
              </div>
            ))}
          </div>
        </Section>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
