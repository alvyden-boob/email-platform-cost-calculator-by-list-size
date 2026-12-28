// /updates/ — Site updates & price check log. The dated ledger behind the
// calculators, set as an editorial long read in the site's own column: the
// snapshot table first (the price history the calculators read), then this
// month's platform checks and the site's own changes, each entry stamped
// with its date like a receipt line. Renders the approved copy in
// content/updates.json word for word.

import updatesContent from "../../content/updates.json";
import Link from "next/link";
import { siteConfig as config } from "../../lib/site-config";
import { SiteHeader, SiteFooter } from "../site/SiteChrome";
import CaptureDataTable, { type CaptureTableData } from "../site/CaptureTable";
import { renderRich } from "../site/richText";

type LogItem = { title?: string; body?: string };
type LogSection = {
  id: string;
  title?: string;
  body?: string;
  items?: LogItem[];
  table?: CaptureTableData;
};
type PageCta = { label: string; href: string; primary?: boolean };
type FaqItem = { question: string; answer: string };
type LogContent = {
  h1: string;
  heroText?: string;
  ctas?: PageCta[];
  sections?: LogSection[];
  faq?: FaqItem[];
};

const content = updatesContent as unknown as LogContent;
const sections = Object.fromEntries((content.sections ?? []).map((s) => [s.id, s]));
const priceHistory = sections["price-history"];
const checkLog = sections["check-log"];
const siteChanges = sections["site-changes"];
const primaryCta = (content.ctas ?? []).find((cta) => cta.primary);
const quietCta = (content.ctas ?? []).find((cta) => !cta.primary);

function LogList({ section }: { section?: LogSection }) {
  if (!section) return null;
  return (
    <section className="section" id={section.id}>
      <h2 className="panel-title">{section.title}</h2>
      {section.body ? (
        <p className="muted prose-measure">{renderRich(section.body)}</p>
      ) : null}
      <ul className="log-entries">
        {(section.items ?? []).map((item) => (
          <li key={item.title}>
            <h3>{item.title}</h3>
            <p className="muted">{renderRich(item.body ?? "")}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}

export default function UpdatesPage() {
  return (
    <>
      <SiteHeader config={config} />
      <main id="main">
        <div className="container">
          <div className="updates-shell">
            <header className="section section--flush-top">
              <h1>{content.h1}</h1>
              {content.heroText ? (
                <p className="lead prose-measure">{renderRich(content.heroText)}</p>
              ) : null}
              <div className="cta-row">
                {primaryCta ? (
                  <Link className="btn btn--primary btn--big" href={primaryCta.href}>
                    {primaryCta.label}
                  </Link>
                ) : null}
                {quietCta ? (
                  <Link className="quiet-link" href={quietCta.href}>
                    {quietCta.label}
                  </Link>
                ) : null}
              </div>
            </header>

            {priceHistory ? (
              <section className="section" id={priceHistory.id}>
                <h2 className="panel-title">{priceHistory.title}</h2>
                {priceHistory.body ? (
                  <p className="muted prose-measure">{renderRich(priceHistory.body)}</p>
                ) : null}
                {priceHistory.table ? (
                  <CaptureDataTable table={priceHistory.table} minWidth={620} />
                ) : null}
              </section>
            ) : null}

            <LogList section={checkLog} />
            <LogList section={siteChanges} />

            {content.faq?.length ? (
              <section className="section" id="updates-faq">
                <dl className="faq-list">
                  {content.faq.map((item) => (
                    <div key={item.question} className="faq-list__entry">
                      <dt>{item.question}</dt>
                      <dd>{renderRich(item.answer)}</dd>
                    </div>
                  ))}
                </dl>
              </section>
            ) : null}
          </div>
        </div>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
