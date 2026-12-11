// /updates/ — the dated price-change ledger. The observed table is the
// evidence (every row dated and linked to the vendor page it came from);
// the levers, the four moves and the why read around it, and the page ends
// with one action into the calculator.
import type { ReactNode } from "react";

import { Points, Section } from "@/components/Layout";
import { SiteFooter, SiteHeader } from "@/components/site/SiteChrome";
import { renderInline } from "@/lib/markdown-lite";
import { uiStringsFor } from "@/lib/ui-strings";
import type { PageContent, PageImage, PageSection, PageTable } from "@/lib/content";
import type { SiteConfig } from "@/lib/site-config";

type UpdatesPageProps = {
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

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

function ObservedTable({ table }: { table: PageTable }) {
  const lastColumn = table.columns.length - 1;
  return (
    <figure className="ledger">
      <figcaption className="ledger__caption">
        {table.lastCheckedAt ? (
          <time dateTime={table.lastCheckedAt}>{table.caption}</time>
        ) : (
          table.caption
        )}
      </figcaption>
      <div className="table-scroll">
        <table className="data-table">
          <thead>
            <tr>
              {table.columns.map((column, index) => (
                <th key={column} scope="col" className={index === lastColumn ? "num" : undefined}>
                  {column}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {table.rows.map((row) => (
              <tr key={row.recordKey ?? row.cells[0]}>
                <th scope="row">
                  {row.sourceUrl ? (
                    <a href={row.sourceUrl} target="_blank" rel="nofollow sponsored noopener">
                      {row.cells[0]}
                    </a>
                  ) : (
                    row.cells[0]
                  )}
                </th>
                {row.cells.slice(1).map((cell, index) => (
                  <td key={index} className={index === row.cells.length - 2 ? "num" : undefined}>
                    {ISO_DATE.test(cell) ? <time dateTime={cell}>{cell}</time> : cell}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </figure>
  );
}

function CaptionedFigure({ image }: { image: PageImage }) {
  return (
    <figure className="figure">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={image.src} alt={image.alt} loading="lazy" />
      <figcaption>
        {image.credit ? (
          image.sourceUrl ? (
            <a href={image.sourceUrl} target="_blank" rel="noopener">
              {image.credit}
            </a>
          ) : (
            image.credit
          )
        ) : null}
      </figcaption>
    </figure>
  );
}

export default function UpdatesPage({ content, config }: UpdatesPageProps) {
  const t = uiStringsFor(config.language);
  const sections = content.sections ?? [];
  return (
    <>
      <SiteHeader config={config} />
      <main id="main">
        <header className="doc-hero">
          <h1>{content.h1}</h1>
          <p className="doc-hero-lead">{renderInline(content.heroText ?? "")}</p>
        </header>
        {sections.map((section) => {
          switch (section.id) {
            case "observed":
              return (
                <Section id={section.id} title={section.title} key={section.id}>
                  {paras(section.body)}
                  {section.table ? <ObservedTable table={section.table} /> : null}
                </Section>
              );
            case "what-drives":
              return (
                <Section id={section.id} title={section.title} key={section.id}>
                  <div className="split-row">
                    <div>
                      {paras(section.body)}
                      <Points items={pointItems(section.items)} />
                    </div>
                    {section.image ? <CaptionedFigure image={section.image} /> : null}
                  </div>
                </Section>
              );
            case "how-to-react":
              return (
                <Section id={section.id} title={section.title} key={section.id}>
                  {paras(section.body)}
                  <Points items={pointItems(section.steps)} ordered />
                </Section>
              );
            default:
              return (
                <Section id={section.id} title={section.title} key={section.id}>
                  {paras(section.body)}
                </Section>
              );
          }
        })}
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
        <div className="page-close closing-action">
          <a className="ss-primary lg" href="/#calculator">
            {t.priceButton}
          </a>
        </div>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
