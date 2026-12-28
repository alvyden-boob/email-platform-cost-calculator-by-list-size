// /email-marketing-cost-comparison/ — the five-platform comparison article.
// Renders the approved copy in content/email-marketing-cost-comparison.json
// in its array order, word for word: the opening carries the two CTA links,
// the vendor and levers sections render their items as cards (three columns
// for the five-item grids, two for the four traps), and the comparison FAQ
// closes the page. The last section's own body ends back at the calculator,
// so the page adds no extra closing block.

import pageContent from "../../content/email-marketing-cost-comparison.json";
import Link from "next/link";
import { siteConfig as config } from "../../lib/site-config";
import { uiStringsFor } from "../../lib/ui-strings";
import { SiteHeader, SiteFooter } from "../site/SiteChrome";
import { renderRich } from "../site/richText";

const t = uiStringsFor(config.language);

type SectionItem = { title: string; body: string };
type PageSection = { id: string; title?: string; body?: string; items?: SectionItem[] };
type FaqItem = { question: string; answer: string };
type PageCta = { label: string; href: string; primary?: boolean };
type ComparisonContent = {
  h1: string;
  heroText?: string;
  ctas?: PageCta[];
  sections?: PageSection[];
  faq?: FaqItem[];
};

const content = pageContent as unknown as ComparisonContent;
const sections = content.sections ?? [];
const primaryCta = (content.ctas ?? []).find((cta) => cta.primary) ?? (content.ctas ?? [])[0];
const quietCta = (content.ctas ?? [])[1];

function ItemCards({ items, columns }: { items: SectionItem[]; columns: 2 | 3 }) {
  return (
    <div className={`grid grid--${columns}`}>
      {items.map((item) => (
        <div className="card" key={item.title}>
          <h3>{item.title}</h3>
          <p className="muted">{renderRich(item.body)}</p>
        </div>
      ))}
    </div>
  );
}

export default function EmailCostComparisonPage() {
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

          {sections.map((section) => (
            <section className="section" id={section.id} key={section.id}>
              <h2 className="panel-title">{section.title}</h2>
              {section.body ? (
                <p className="muted prose-measure">{renderRich(section.body)}</p>
              ) : null}
              {section.items?.length ? (
                <ItemCards items={section.items} columns={section.items.length === 4 ? 2 : 3} />
              ) : null}
            </section>
          ))}

          {content.faq?.length ? (
            <section className="section" id="faq">
              <h2 className="panel-title">{t.comparisonFaqTitle}</h2>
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
        </div>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
