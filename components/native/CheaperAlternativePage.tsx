// /cheaper-alternative-to-mailchimp/ — the per-size savings comparison.
// Renders the approved copy in content/cheaper-alternative-to-mailchimp.json
// word for word. The savings table renders from the copy's own `table` field
// with the cheapest paid plan in each row picked out; the small-list and
// big-list reads sit side by side at desktop and stack on a phone; the FAQ
// closes the page as the markup orders.

import pageContent from "../../content/cheaper-alternative-to-mailchimp.json";
import Link from "next/link";
import { siteConfig as config } from "../../lib/site-config";
import { SiteHeader, SiteFooter } from "../site/SiteChrome";
import { renderRich } from "../site/richText";
import CaptureDataTable, { type CaptureTableData } from "../site/CaptureTable";

type PageSection = {
  id: string;
  title?: string;
  body?: string;
  table?: CaptureTableData;
};
type FaqItem = { question: string; answer: string };
type PageCta = { label: string; href: string; primary?: boolean };
type CheaperPageContent = {
  h1: string;
  heroText?: string;
  ctas?: PageCta[];
  sections?: PageSection[];
  faq?: FaqItem[];
};

const content = pageContent as unknown as CheaperPageContent;
const sections = Object.fromEntries((content.sections ?? []).map((s) => [s.id, s]));
const primaryCta = (content.ctas ?? []).find((cta) => cta.primary) ?? (content.ctas ?? [])[0];
const quietCta = (content.ctas ?? [])[1];
const priceTable = sections["price-table"];
const smallLists = sections["small-lists"];
const bigLists = sections["big-lists"];
const billingChoice = sections["billing-choice"];
const switching = sections["switching"];
const faqs = sections["faqs"];

function ProseSection({ section, side }: { section?: PageSection; side?: boolean }) {
  if (!section) return null;
  return (
    <section className="section" id={section.id}>
      <h2 className="panel-title">{section.title}</h2>
      <p className={side ? "muted" : "muted prose-measure"}>{renderRich(section.body ?? "")}</p>
    </section>
  );
}

export default function CheaperAlternativePage() {
  return (
    <>
      <SiteHeader config={config} />
      <main id="main">
        <div className="container platform-page">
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

          {priceTable ? (
            <section className="section" id={priceTable.id}>
              <h2 className="panel-title">{priceTable.title}</h2>
              {priceTable.body ? (
                <p className="muted prose-measure">{renderRich(priceTable.body)}</p>
              ) : null}
              {priceTable.table ? (
                <CaptureDataTable table={priceTable.table} markCheapest minWidth={620} />
              ) : null}
            </section>
          ) : null}

          {smallLists || bigLists ? (
            <div className="grid grid--2">
              <ProseSection section={smallLists} side />
              <ProseSection section={bigLists} side />
            </div>
          ) : null}

          <ProseSection section={billingChoice} />
          <ProseSection section={switching} />

          {faqs ? (
            <section className="section" id={faqs.id}>
              <h2 className="panel-title">{faqs.title}</h2>
              {faqs.body ? <p className="muted">{renderRich(faqs.body)}</p> : null}
              <div className="faq">
                {(content.faq ?? []).map((item) => (
                  <details key={item.question}>
                    <summary>{item.question}</summary>
                    <p>{renderRich(item.answer)}</p>
                  </details>
                ))}
              </div>
            </section>
          ) : null}
        </div>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
