// /platforms/mailchimp-pricing-calculator/ — Mailchimp's own lane of the
// bench. The drawing puts the calculator on the first screen, under the h1
// alone: inputs left, dated receipt right. The prose beneath answers the
// questions in order (how Mailchimp prices a list, a worked estimate, where
// the estimate ends), the FAQ follows, and the closing hands back to the
// tool with its own verb.

import Link from "next/link";
import { siteConfig as config } from "../../lib/site-config";
import { renderRich } from "../site/richText";
import { SiteHeader, SiteFooter } from "../site/SiteChrome";
import MailchimpQuote from "../site/MailchimpQuote";
import pageContent from "../../content/mailchimp-pricing-calculator.json";

type ContentItem = { title: string; body: string };
type ContentStep = { title: string; body: string };
type ContentSection = {
  id: string;
  title?: string;
  body?: string;
  items?: ContentItem[];
  steps?: ContentStep[];
};
type ContentCta = { label: string; href: string; primary?: boolean };
type MailchimpPageContent = {
  h1: string;
  heroText?: string;
  ctas?: ContentCta[];
  sections?: ContentSection[];
  faq?: { question: string; answer: string }[];
};

const content = pageContent as MailchimpPageContent;

const ctas = content.ctas ?? [];
const primaryCta = ctas.find((cta) => cta.primary) ?? ctas[0];
const quietCta = ctas.find((cta) => !cta.primary);
const TOOL_ANCHOR = "#mailchimp-calculator";

export default function MailchimpPricingCalculatorPage() {
  return (
    <>
      <SiteHeader config={config} />
      <main id="main">
        <div className="container platform-page">
          {/* One compact headline line; the tool takes the first screen. */}
          <header className="section section--flush-top">
            <h1>{content.h1}</h1>
          </header>

          <MailchimpQuote />

          {content.heroText ? (
            <section className="section">
              <p className="lead">{renderRich(content.heroText)}</p>
            </section>
          ) : null}

          {(content.sections ?? []).map((section) => (
            <section className="section" id={section.id} key={section.id}>
              {section.title ? <h2>{section.title}</h2> : null}
              {section.body ? <p className="muted">{renderRich(section.body)}</p> : null}
              {section.items?.length ? <SectionCards items={section.items} /> : null}
              {section.steps?.length ? <SectionSteps steps={section.steps} /> : null}
            </section>
          ))}

          {content.faq?.length ? (
            <section className="section">
              <h2>Frequently asked questions</h2>
              <div className="faq">
                {content.faq.map((item) => (
                  <details key={item.question}>
                    <summary>{item.question}</summary>
                    <p className="muted">{renderRich(item.answer)}</p>
                  </details>
                ))}
              </div>
            </section>
          ) : null}

          {primaryCta ? (
            <section className="section" id="back-to-the-calculator">
              <div className="closing">
                <div className="closing-action">
                  <a className="btn btn--primary btn--big" href={TOOL_ANCHOR}>
                    {primaryCta.label}
                  </a>
                </div>
                {quietCta ? (
                  <ul className="closing-links">
                    <li>
                      <Link className="quiet-link" href={quietCta.href}>
                        {quietCta.label}
                      </Link>
                    </li>
                  </ul>
                ) : null}
              </div>
            </section>
          ) : null}
        </div>
      </main>
      <SiteFooter config={config} />
    </>
  );
}

function SectionCards({ items }: { items: ContentItem[] }) {
  return (
    <div className="grid grid--2">
      {items.map((item) => (
        <article className="card" key={item.title}>
          <h3>{item.title}</h3>
          <p className="muted">{renderRich(item.body)}</p>
        </article>
      ))}
    </div>
  );
}

function SectionSteps({ steps }: { steps: ContentStep[] }) {
  return (
    <ol className="steps">
      {steps.map((step) => (
        <li key={step.title}>
          <h3>{step.title}</h3>
          <p className="muted">{renderRich(step.body)}</p>
        </li>
      ))}
    </ol>
  );
}
