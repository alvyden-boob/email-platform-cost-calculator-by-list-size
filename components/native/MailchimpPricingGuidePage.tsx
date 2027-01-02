// /mailchimp-pricing/ — the Mailchimp pricing guide page: the guide form of
// the "mailchimp pricing" need (the tool form lives at
// /platforms/mailchimp-pricing-calculator/). Renders the approved copy in
// content/mailchimp-pricing.json as written (no rewording) and hands visitors
// on to the hub calculator and the Mailchimp tool page through the links the
// copy itself carries ([email marketing cost calculator](/) in the hero and
// closing prose, plus the page's ctas). Same chrome, type, palette and
// section components as the rest of the site — no new look, no new
// dependency. Bodies carry markdown links, rendered by renderRich. The <head>
// stays with the route contract and PageRenderer — canonical
// /mailchimp-pricing/, indexable robots, title/description targeting
// "mailchimp pricing", and the site's one merged JSON-LD graph — so this
// component emits no competing head tags or schema script.

import pageContent from "../../content/mailchimp-pricing.json";
import Link from "next/link";
import { siteConfig as config } from "../../lib/site-config";
import { uiStringsFor } from "../../lib/ui-strings";
import { SiteHeader, SiteFooter } from "../site/SiteChrome";
import { renderRich } from "../site/richText";

const t = uiStringsFor(config.language ?? "en");

type SectionItem = { title?: string; body?: string };
type CaptureTableData = {
  caption?: string;
  columns?: string[];
  rows?: { cells?: string[]; observedAt?: string; sourceUrl?: string }[];
  lastCheckedAt?: string;
};
type PageSection = {
  id: string;
  title?: string;
  body?: string;
  items?: SectionItem[];
  table?: CaptureTableData;
};
type FaqItem = { question: string; answer: string };
type PageCta = { label: string; href: string; primary?: boolean };
type MailchimpGuidePageContent = {
  h1: string;
  heroText?: string;
  closingTitle?: string;
  ctas?: PageCta[];
  sections?: PageSection[];
  faq?: FaqItem[];
};

const content = pageContent as unknown as MailchimpGuidePageContent;
const sections = content.sections ?? [];
const primaryCta =
  (content.ctas ?? []).find((cta) => cta.primary) ?? (content.ctas ?? [])[0];
const quietCta = (content.ctas ?? [])[1];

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

// The cited capture table: each authored row carries the figure, its unit
// (USD/month), the vendor page and the date the figure was read, so the
// primary source ships beside the numbers.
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
      <h2 className="panel-title">{section.title}</h2>
      {section.body ? <p className="muted prose-measure">{renderRich(section.body)}</p> : null}
      {section.table ? <CaptureTable table={section.table} /> : null}
      {section.items?.length ? <SectionCards items={section.items} /> : null}
    </section>
  );
}

export default function MailchimpPricingGuidePage() {
  return (
    <>
      <SiteHeader config={config} />
      <main id="main">
        <div className="container platform-page">
          <header className="section section--flush-top">
            <h1>{content.h1}</h1>
            {content.heroText ? <p className="lead">{renderRich(content.heroText)}</p> : null}
          </header>

          {sections.map((section) => (
            <ReadingSection key={section.id} section={section} />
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

          {primaryCta ? (
            <section className="section section--tight">
              {content.closingTitle ? (
                <h2 className="panel-title">{content.closingTitle}</h2>
              ) : null}
              <div className="closing">
                <Link className="btn btn--primary btn--big" href={primaryCta.href}>
                  {primaryCta.label}
                </Link>
                <ul className="closing-links">
                  {quietCta ? (
                    <li>
                      <Link className="quiet-link" href={quietCta.href}>
                        {quietCta.label}
                      </Link>
                    </li>
                  ) : null}
                </ul>
              </div>
            </section>
          ) : null}
        </div>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
