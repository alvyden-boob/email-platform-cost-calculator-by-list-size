// /platforms/mailchimp-pricing-calculator/ — the Mailchimp-only tool_variant
// page. Renders the approved copy in content/mailchimp-pricing-calculator.json
// as written (no rewording) and hosts the preset Mailchimp quote tool. Same
// chrome, type, palette and section components as the rest of the site — no
// new look, no new dependency. Bodies carry markdown links, rendered by
// renderRich; the hero's source phrase is turned into the link it names.

import pageContent from "../../content/mailchimp-pricing-calculator.json";
import Link from "next/link";
import { MailchimpTierTable } from "../site/TierRatesTable";
import { Fragment } from "react";
import type { ReactNode } from "react";
import { siteConfig as config } from "../../lib/site-config";
import { uiStringsFor } from "../../lib/ui-strings";
import { SiteHeader, SiteFooter } from "../site/SiteChrome";
import { renderRich } from "../site/richText";
import MailchimpQuote from "../site/MailchimpQuote";

const t = uiStringsFor(config.language);

type SectionItem = { title?: string; body?: string };
type SectionStep = { title?: string; body?: string };
type CaptureTableData = {
  caption?: string;
  columns?: string[];
  rows?: { cells?: string[]; observedAt?: string; sourceUrl?: string }[];
  lastCheckedAt?: string;
};
type SectionImage = { src: string; alt: string; credit?: string; sourceUrl?: string };
type PageSection = {
  id: string;
  title?: string;
  body?: string;
  items?: SectionItem[];
  steps?: SectionStep[];
  table?: CaptureTableData;
  mailchimpTable?: boolean;
  image?: SectionImage;
};
type FaqItem = { question: string; answer: string };
type PageCta = { label: string; href: string };
type MailchimpPageContent = {
  h1: string;
  heroText?: string;
  closingTitle?: string;
  ctas?: PageCta[];
  sections?: PageSection[];
  faq?: FaqItem[];
};

const content = pageContent as unknown as MailchimpPageContent;
const sections = content.sections ?? [];
const primaryCta = (content.ctas ?? [])[0];
const quietCta = (content.ctas ?? [])[1];
const toolTitle = primaryCta?.label ?? "Estimate your Mailchimp cost";

// The frozen copy declares these section ids for this page; the rendered
// sections carry their own ids. Each frozen anchor sits on the heading of the
// section that covers the same ground, so links to the frozen ids land there
// instead of falling through to the top of the page.
const ANCHOR_ALIASES: Record<string, string> = {
  "peak-contact-billing": "how-mailchimp-bills",
  "contact-tier-costs": "cost-per-contact",
  calculator: "worked-example",
  closing: "when-prices-change",
};

// Phrases the hero copy itself names, mapped to the pages they point at.
// Exact, case-sensitive, longest first, so no word of the approved copy changes.
const LINK_PHRASES: { phrase: string; href: string; external?: boolean }[] = [
  { phrase: "Mailchimp's own pricing page", href: "https://mailchimp.com/pricing/", external: true },
  { phrase: "methodology page", href: "/updates/" },
  { phrase: "the pricing page", href: "/pricing/" },
];

function linkify(text: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  let rest = text;
  let key = 0;
  while (rest.length) {
    let best: { phrase: (typeof LINK_PHRASES)[number]; at: number } | null = null;
    for (const phrase of LINK_PHRASES) {
      const at = rest.indexOf(phrase.phrase);
      if (at === -1) continue;
      if (
        best === null ||
        at < best.at ||
        (at === best.at && phrase.phrase.length > best.phrase.phrase.length)
      ) {
        best = { phrase, at };
      }
    }
    if (best === null) {
      nodes.push(renderRich(rest));
      break;
    }
    if (best.at > 0) nodes.push(renderRich(rest.slice(0, best.at)));
    const { phrase } = best;
    nodes.push(
      phrase.external ? (
        <a key={key} href={phrase.href} target="_blank" rel="nofollow sponsored noopener">
          {phrase.phrase}
        </a>
      ) : (
        <Link key={key} href={phrase.href}>
          {phrase.phrase}
        </Link>
      ),
    );
    key += 1;
    rest = rest.slice(best.at + phrase.phrase.length);
  }
  return nodes;
}

function formatDate(iso?: string): string | null {
  if (!iso) return null;
  const date = new Date(`${iso}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}

function CaptureTable({ table }: { table: CaptureTableData }) {
  const readOn = formatDate(table.lastCheckedAt);
  return (
    <figure className="figure table-figure">
      <div className="ss-scroll">
        <table className="data-table">
          {table.caption ? <caption>{table.caption}</caption> : null}
          <thead>
            <tr>
              {(table.columns ?? []).map((column) => (
                <th scope="col" key={column}>
                  {column}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {(table.rows ?? []).map((row, rowIndex) => (
              <tr key={row.observedAt && row.sourceUrl ? `${rowIndex}-${row.sourceUrl}` : rowIndex}>
                {(row.cells ?? []).map((cell, cellIndex) =>
                  cellIndex === 0 && row.sourceUrl ? (
                    <th scope="row" key={cellIndex}>
                      <a href={row.sourceUrl} target="_blank" rel="nofollow sponsored noopener">
                        {cell}
                      </a>
                    </th>
                  ) : (
                    <td key={cellIndex}>{cell}</td>
                  ),
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {readOn ? (
        <figcaption className="muted">
          Each figure read on <time dateTime={table.lastCheckedAt}>{readOn}</time> from the vendor
          page linked in its row.
        </figcaption>
      ) : null}
    </figure>
  );
}

function SectionSteps({ steps }: { steps: SectionStep[] }) {
  return (
    <ol className="steps">
      {steps.map((step, index) => (
        <li key={step.title ?? index}>
          <span className="step-num">{index + 1}</span>
          <div>
            {step.title ? <strong>{step.title}</strong> : null}
            {step.body ? <p>{renderRich(step.body)}</p> : null}
          </div>
        </li>
      ))}
    </ol>
  );
}

function SectionCards({ items }: { items: SectionItem[] }) {
  return (
    <div className="grid grid--2">
      {items.map((item) => (
        <div className="card" key={item.title}>
          <h3>{item.title}</h3>
          <p className="muted">{renderRich(item.body ?? "")}</p>
        </div>
      ))}
    </div>
  );
}

function ReadingSection({ section }: { section: PageSection }) {
  return (
    <section className="section" id={section.id}>
      <h2 className="panel-title" id={ANCHOR_ALIASES[section.id]}>{section.title}</h2>
      {section.body && section.steps?.length ? (
        <div className="grid grid--2">
          <p className="muted prose-measure">{renderRich(section.body)}</p>
          <div>
            <SectionSteps steps={section.steps} />
          </div>
        </div>
      ) : section.body ? (
        <p className="muted prose-measure">{renderRich(section.body)}</p>
      ) : null}
      {section.mailchimpTable ? (
        <MailchimpTierTable />
      ) : section.table ? (
        <CaptureTable table={section.table} />
      ) : null}
      {section.items?.length ? <SectionCards items={section.items} /> : null}
      {!section.body && section.steps?.length ? <SectionSteps steps={section.steps} /> : null}
      {section.image ? (
        <figure className="figure media-figure">
          <img src={section.image.src} alt={section.image.alt} loading="lazy" />
          {section.image.credit ? <figcaption>{section.image.credit}</figcaption> : null}
        </figure>
      ) : null}
    </section>
  );
}

export default function MailchimpPricingCalculatorPage() {
  return (
    <>
      <SiteHeader config={config} />
      <main id="main">
        <div className="container platform-page">
          <header className="section section--flush-top">
            <h1>{content.h1}</h1>
            {content.heroText ? <p className="lead">{linkify(content.heroText)}</p> : null}
          </header>

          <section className="section" id="calculator">
            <h2 className="panel-title" id="worked-example">{toolTitle}</h2>
            <MailchimpQuote />
          </section>

          {sections.map((section) => (
            <Fragment key={section.id}>
              <ReadingSection section={section} />
            </Fragment>
          ))}

          {content.faq?.length ? (
            <section className="section">
              <h2>{t.faqTitle}</h2>
              <div className="faq">
                {content.faq.map((item) => (
                  <details key={item.question}>
                    <summary>{item.question}</summary>
                    <p>{renderRich(item.answer)}</p>
                  </details>
                ))}
              </div>
            </section>
          ) : null}

          <section className="section section--tight" id="when-prices-change">
            {content.closingTitle ? (
              <h2 className="panel-title">{content.closingTitle}</h2>
            ) : null}
            <div className="closing">
              <a className="btn btn--primary btn--big" href="#calculator">
                {toolTitle}
              </a>
              <ul className="closing-links">
                {quietCta ? (
                  <li>
                    <Link className="quiet-link" href={quietCta.href}>
                      {quietCta.label}
                    </Link>
                  </li>
                ) : null}
                <li>
                  <Link className="quiet-link" href="/how-much-does-email-marketing-cost/">
                    How much does email marketing cost? The plain guide
                  </Link>
                </li>
                <li>
                  <Link className="quiet-link" href="/email-marketing-cost-comparison/">
                    Email marketing cost comparison at your list size
                  </Link>
                </li>
                <li>
                  <Link className="quiet-link" href="/cheaper-alternative-to-mailchimp/">
                    The cheaper alternative to Mailchimp at your list size
                  </Link>
                </li>
                <li>
                  <Link className="quiet-link" href="/klaviyo-pricing/">
                    Klaviyo pricing: what you actually pay, by contact count
                  </Link>
                </li>
              </ul>
            </div>
          </section>
        </div>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
