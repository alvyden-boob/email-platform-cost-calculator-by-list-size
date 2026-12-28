// /klaviyo-pricing/ — the Klaviyo pricing article. Renders the approved copy
// in content/klaviyo-pricing.json in its order, word for word; the
// composition intent puts the calculator first, before the dated tier ladder.
// The tier table renders from the copy's own `table` field (CaptureTable adds
// only the source link — the caption already carries the checked date), the
// how-bill-grows items as cards, and the FAQ as the site's details list.

import pageContent from "../../content/klaviyo-pricing.json";
import Link from "next/link";
import { siteConfig as config } from "../../lib/site-config";
import { uiStringsFor } from "../../lib/ui-strings";
import { SiteHeader, SiteFooter } from "../site/SiteChrome";
import { renderRich } from "../site/richText";
import CaptureTable, { type CaptureTableData } from "../site/CaptureTable";
import KlaviyoQuote from "../site/KlaviyoQuote";

const t = uiStringsFor(config.language);

type SectionItem = { title?: string; body?: string };
type PageSection = {
  id: string;
  title?: string;
  body?: string;
  items?: SectionItem[];
  table?: CaptureTableData;
};
type FaqItem = { question: string; answer: string };
type PageCta = { label: string; href: string; primary?: boolean };
type KlaviyoPageContent = {
  h1: string;
  heroText?: string;
  ctas?: PageCta[];
  sections?: PageSection[];
  faq?: FaqItem[];
};

const content = pageContent as unknown as KlaviyoPageContent;
const sections = content.sections ?? [];
const primaryCta =
  (content.ctas ?? []).find((cta) => cta.primary) ?? (content.ctas ?? [])[0];
const quietCta = (content.ctas ?? [])[1];
const toolTitle = primaryCta?.label ?? "Price my list now";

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

export default function KlaviyoPricingPage() {
  return (
    <>
      <SiteHeader config={config} />
      <main id="main">
        <div className="container platform-page">
          <header className="section section--flush-top">
            <h1>{content.h1}</h1>
            {content.heroText ? <p className="lead">{renderRich(content.heroText)}</p> : null}
          </header>

          {/* The calculator leads: the brief and the composition intent both
              put the tool before the dated tier ladder. */}
          <KlaviyoQuote />

          {sections.map((section) => (
            <section className="section" id={section.id} key={section.id}>
              <h2 className="panel-title">{section.title}</h2>
              {section.body ? (
                <p className="muted prose-measure">{renderRich(section.body)}</p>
              ) : null}
              {section.table ? (
                <CaptureTable
                  table={section.table}
                  sourceLabel="Klaviyo's pricing page"
                  sourceRel="nofollow sponsored noopener"
                  dateInCaption
                />
              ) : null}
              {section.items?.length ? <SectionCards items={section.items} /> : null}
            </section>
          ))}

          {content.faq?.length ? (
            <section className="section" id="faq">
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

          <section className="section section--tight">
            <div className="closing">
              <a className="btn btn--primary btn--big" href="#klaviyo-calculator">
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
