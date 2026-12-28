// /constant-contact-pricing/ — the Constant Contact price-ladder article.
// Renders the approved copy in content/constant-contact-pricing.json in its
// order, word for word; the composition intent puts the preset calculator
// first, before the dated three-plan table. The table renders from the copy's
// own `table` field (CaptureTable adds the source line and the checked date —
// the caption itself carries none), and the FAQ items render as the site's
// details list under the copy's own "faqs" heading.

import pageContent from "../../content/constant-contact-pricing.json";
import Link from "next/link";
import { siteConfig as config } from "../../lib/site-config";
import { SiteHeader, SiteFooter } from "../site/SiteChrome";
import { renderRich } from "../site/richText";
import CaptureTable, { type CaptureTableData } from "../site/CaptureTable";
import LadderQuote from "../site/LadderQuote";

type FaqItem = { question: string; answer: string };
type PageCta = { label: string; href: string; primary?: boolean };
type PageSection = {
  id: string;
  title?: string;
  body?: string;
  table?: CaptureTableData;
};
type ConstantContactPageContent = {
  h1: string;
  heroText?: string;
  ctas?: PageCta[];
  sections?: PageSection[];
  faq?: FaqItem[];
};

const content = pageContent as unknown as ConstantContactPageContent;
const sections = content.sections ?? [];
const primaryCta =
  (content.ctas ?? []).find((cta) => cta.primary) ?? (content.ctas ?? [])[0];
const quietCta = (content.ctas ?? [])[1];

export default function ConstantContactPricingPage() {
  return (
    <>
      <SiteHeader config={config} />
      <main id="main">
        <div className="container platform-page">
          <header className="section section--flush-top">
            <h1>{content.h1}</h1>
            {content.heroText ? <p className="lead">{renderRich(content.heroText)}</p> : null}
          </header>

          {/* The calculator leads: the brief puts the tool before the table. */}
          <LadderQuote vendor="constantcontact" />

          {sections.map((section) => (
            <section className="section" id={section.id} key={section.id}>
              <h2 className="panel-title">{section.title}</h2>
              {section.body ? (
                <p className="muted prose-measure">{renderRich(section.body)}</p>
              ) : null}
              {section.table ? (
                <CaptureTable
                  table={section.table}
                  sourceLabel="sidebysend.com's Constant Contact pricing comparison"
                />
              ) : null}
              {section.id === "faqs" && content.faq?.length ? (
                <div className="faq">
                  {content.faq.map((item) => (
                    <details key={item.question}>
                      <summary>{item.question}</summary>
                      <p>{renderRich(item.answer)}</p>
                    </details>
                  ))}
                </div>
              ) : null}
            </section>
          ))}

          <section className="section section--tight">
            <div className="closing">
              {primaryCta ? (
                <Link className="btn btn--primary btn--big" href={primaryCta.href}>
                  {primaryCta.label}
                </Link>
              ) : null}
              <ul className="closing-links">
                {quietCta ? (
                  <li>
                    <Link className="quiet-link" href={quietCta.href}>
                      {quietCta.label}
                    </Link>
                  </li>
                ) : null}
                <li>
                  <Link className="quiet-link" href="/cheaper-alternative-to-mailchimp/">
                    The cheaper alternative to Mailchimp at your list size
                  </Link>
                </li>
                <li>
                  <Link className="quiet-link" href="/activecampaign-pricing/">
                    ActiveCampaign pricing: the full price ladder by list size
                  </Link>
                </li>
                <li>
                  <Link className="quiet-link" href="/how-much-does-email-marketing-cost/">
                    How much does email marketing cost? The plain guide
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
