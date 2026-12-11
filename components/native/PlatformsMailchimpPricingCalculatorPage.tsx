// /platforms/mailchimp-pricing-calculator/ — the Mailchimp-focused tool
// page: the site's real calculator, preset to Mailchimp focus, leads the
// page; the billing explainer, the per-contact panel, the worked example
// and the staleness note follow, and the page ends on one action back to
// this page's tool.
import type { ReactNode } from "react";

import { HeroTool, Points, Section } from "@/components/Layout";
import { SiteFooter, SiteHeader } from "@/components/site/SiteChrome";
import CostCalculator from "@/components/CostCalculator";
import CostPerContact from "./CostPerContact";
import { renderInline } from "@/lib/markdown-lite";
import { uiStringsFor } from "@/lib/ui-strings";
import type { PageContent, PageImage, PageSection, PageTable } from "@/lib/content";
import type { SiteConfig } from "@/lib/site-config";

type MailchimpPageProps = {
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

function LedgerTable({ table }: { table: PageTable }) {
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
              {table.columns.map((column) => (
                <th key={column} scope="col">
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
                  <td key={index}>{ISO_DATE.test(cell) ? <time dateTime={cell}>{cell}</time> : cell}</td>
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

export default function PlatformsMailchimpPricingCalculatorPage({
  content,
  config,
}: MailchimpPageProps) {
  const t = uiStringsFor(config.language);
  const lead = (content.heroText ?? "").split(/(?<=[.!?])\s/)[0];
  const sections = content.sections ?? [];
  const primaryCta = (content.ctas ?? []).find((cta) => cta.primary);
  return (
    <>
      <SiteHeader config={config} />
      <main id="main">
        <HeroTool id="calculator" title={content.h1} lead={<>{renderInline(lead)}</>}>
          <CostCalculator strings={t} brandName={config.brandName} focus="mailchimp" />
        </HeroTool>
        {sections.map((section) => {
          switch (section.id) {
            case "how-mailchimp-bills":
              return (
                <Section id={section.id} title={section.title} key={section.id}>
                  {paras(section.body)}
                  {section.table ? <LedgerTable table={section.table} /> : null}
                  <Points items={pointItems(section.items)} />
                </Section>
              );
            case "cost-per-contact":
              return (
                <Section id={section.id} title={section.title} key={section.id}>
                  <div className="split-row">
                    <div>
                      {paras(section.body)}
                      <Points items={pointItems(section.items)} />
                    </div>
                    <aside>
                      <CostPerContact strings={t} />
                    </aside>
                  </div>
                </Section>
              );
            case "worked-example":
              return (
                <Section id={section.id} title={section.title} key={section.id}>
                  {paras(section.body)}
                  <Points items={pointItems(section.steps)} ordered />
                </Section>
              );
            case "when-prices-change":
              return (
                <Section id={section.id} title={section.title} key={section.id}>
                  <div className="split-row">
                    <div>{paras(section.body)}</div>
                    {section.image ? <CaptionedFigure image={section.image} /> : null}
                  </div>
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
          <a className="ss-primary lg" href="#calculator">
            {primaryCta?.label ?? t.priceButton}
          </a>
        </div>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
