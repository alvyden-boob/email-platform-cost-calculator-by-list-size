// /email-marketing-budget/ — the budget-planning guide. Renders the approved
// copy in content/email-marketing-budget.json as written (no rewording).
// Same chrome, type, palette and section components as
// /how-much-does-email-marketing-cost/ and /activecampaign-pricing/ — no new
// look, no new dependency, no tool, no sign-in, no price: this page is
// content over the calculator's dated vendor reads. Step sections render
// their items as equal-width cards; the FAQ items render as the site's
// details list; bodies carry markdown links (renderRich renders them).

import pageContent from "../../content/email-marketing-budget.json";
import Link from "next/link";
import { siteConfig as config } from "../../lib/site-config";
import { SiteHeader, SiteFooter } from "../site/SiteChrome";
import { renderRich } from "../site/richText";
import CaptureDataTable, { type CaptureTableData } from "../site/CaptureTable";

type SectionItem = { title?: string; body?: string };
type FaqItem = { question: string; answer: string };
type PageSection = {
  id: string;
  title?: string;
  body?: string;
  items?: SectionItem[];
  steps?: { title?: string; body?: string }[];
  table?: CaptureTableData;
};
type PageCta = { label: string; href: string; primary?: boolean };
type BudgetPageContent = {
  h1: string;
  heroText?: string;
  ctas?: PageCta[];
  sections?: PageSection[];
  faq?: FaqItem[];
};

const content = pageContent as unknown as BudgetPageContent;
const sections = content.sections ?? [];
const faq = content.faq ?? [];
const primaryCta =
  (content.ctas ?? []).find((cta) => cta.primary) ?? (content.ctas ?? [])[0];
const quietCta = (content.ctas ?? [])[1];

const paragraphs = (body?: string) =>
  (body ?? "").split(/\n\n+/).filter(Boolean);

function SectionCards({ items }: { items: SectionItem[] }) {
  return (
    <div className="grid grid--3">
      {items.map((item) => (
        <div className="card" key={item.title}>
          <h3>{item.title}</h3>
          <p className="muted">{renderRich(item.body ?? "")}</p>
        </div>
      ))}
    </div>
  );
}

function FaqItems({ items }: { items: FaqItem[] }) {
  return (
    <div className="faq">
      {items.map((item) => (
        <details key={item.question}>
          <summary>{item.question}</summary>
          <p>{renderRich(item.answer ?? "")}</p>
        </details>
      ))}
    </div>
  );
}

function PageSectionBlock({ section }: { section: PageSection }) {
  return (
    <section className="section" id={section.id}>
      <h2 className="panel-title">{section.title}</h2>
      {paragraphs(section.body).map((text, index) => (
        <p className="muted prose-measure" key={index}>
          {renderRich(text)}
        </p>
      ))}
      {section.steps?.length ? (
        <ol className="step-cards grid grid--2">
          {section.steps.map((step) => (
            <li className="card" key={step.title}>
              <h3>{step.title}</h3>
              <p className="muted">{renderRich(step.body ?? "")}</p>
            </li>
          ))}
        </ol>
      ) : null}
      {section.table ? <CaptureDataTable table={section.table} /> : null}
      {section.items?.length ? <SectionCards items={section.items} /> : null}
    </section>
  );
}

export default function EmailMarketingBudgetPage() {
  return (
    <>
      <SiteHeader config={config} />
      <main id="main">
        <div className="container platform-page">
          <header className="section section--flush-top">
            <h1>{content.h1}</h1>
            {content.heroText ? (
              <p className="lead">{renderRich(content.heroText)}</p>
            ) : null}
          </header>

          {primaryCta ? (
            <div className="closing">
              <Link className="btn btn--primary btn--big" href={primaryCta.href}>
                {primaryCta.label}
              </Link>
              {quietCta ? (
                <Link className="quiet-link" href={quietCta.href}>
                  {quietCta.label}
                </Link>
              ) : null}
            </div>
          ) : null}

          {sections.map((section) => (
            <PageSectionBlock section={section} key={section.id} />
          ))}

          {faq.length ? (
            <section className="section" id="faq">
              <h2 className="panel-title">Budget FAQ</h2>
              <FaqItems items={faq} />
            </section>
          ) : null}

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
              </ul>
            </div>
          </section>
        </div>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
