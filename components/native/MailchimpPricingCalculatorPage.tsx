// /platforms/mailchimp-pricing-calculator/ — the Mailchimp-only tool_variant
// page. Renders the approved copy in
// content/platforms-mailchimp-pricing-calculator.json as written (no
// rewording) and hosts the preset Mailchimp quote tool. Same chrome, type,
// palette and section components as the rest of the site — no new look, no
// new dependency. The sources phrases in the copy are turned into the links
// they name; the words themselves are untouched.

import pageContent from "../../content/platforms-mailchimp-pricing-calculator.json";
import Link from "next/link";
import type { ReactNode } from "react";
import { siteConfig as config } from "../../lib/site-config";
import { uiStringsFor } from "../../lib/ui-strings";
import { CAPTURED_AT } from "../../lib/rates";
import { SiteHeader, SiteFooter } from "../site/SiteChrome";
import { renderRich } from "../site/richText";
import MailchimpQuote from "../site/MailchimpQuote";

const t = uiStringsFor(config.language);

type SectionItem = { title?: string; body?: string };
type PageSection = {
  id: string;
  title?: string;
  body?: string;
  items?: SectionItem[];
  figure?: { src: string; alt: string; caption: string };
};
type FaqItem = { question: string; answer: string };
type PageCta = { label: string; href: string };
type MailchimpPageContent = {
  h1: string;
  heroText?: string;
  ctas?: PageCta[];
  sections?: PageSection[];
  faq?: FaqItem[];
};

const content = pageContent as unknown as MailchimpPageContent;
const sections = content.sections ?? [];
const sectionById = (id: string): PageSection | undefined =>
  sections.find((section) => section.id === id);

const calculatorSection = sectionById("calculator");
const workedExamples = sectionById("worked-examples");
const readingSections = sections.filter((section) => section.id !== "calculator");
const hubCta = (content.ctas ?? [])[0];

// Phrases the copy itself names, mapped to the pages they point at. Exact,
// case-sensitive, longest first, so no word of the approved copy changes.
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
        <a key={key} href={phrase.href} target="_blank" rel="noopener noreferrer">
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

export default function MailchimpPricingCalculatorPage() {
  return (
    <>
      <SiteHeader config={config} />
      <main id="main">
        <div className="container platform-page">
          <header className="section section--flush-top">
            <h1>{content.h1}</h1>
            {content.heroText ? <p className="lead">{linkify(content.heroText)}</p> : null}
            <p className="muted">
              Rates last checked <time dateTime={CAPTURED_AT}>3 December 2026</time>; every price
              move we catch is dated in the{" "}
              <Link href="/updates/">price-change log</Link>.
            </p>
          </header>

          {calculatorSection ? (
            <section className="section" id={calculatorSection.id}>
              <h2 className="panel-title">{calculatorSection.title}</h2>
              {calculatorSection.body ? <p className="muted">{renderRich(calculatorSection.body)}</p> : null}
              <MailchimpQuote />
            </section>
          ) : null}

          {readingSections.map((section) => (
            <section className="section" id={section.id} key={section.id}>
              <h2 className="panel-title">{section.title}</h2>
              <div className={section.figure ? "prose-split" : undefined}>
                <div>
                  {section.body ? <p>{linkify(section.body)}</p> : null}
                  {section.items?.length ? (
                    <div className="grid grid--3">
                      {section.items.map((item) => (
                        <div className="card" key={item.title}>
                          <h3>{item.title}</h3>
                          <p className="muted">{renderRich(item.body ?? "")}</p>
                        </div>
                      ))}
                    </div>
                  ) : null}
                </div>
                {section.figure ? (
                  <figure className="figure media-figure">
                    <img
                      src={section.figure.src}
                      alt={section.figure.alt}
                      loading="lazy"
                    />
                    <figcaption>{section.figure.caption}</figcaption>
                  </figure>
                ) : null}
              </div>
              {section.id === "against-the-hub" && hubCta ? (
                <p className="closing-links">
                  <Link className="quiet-link" href={hubCta.href}>
                    {hubCta.label}
                  </Link>
                </p>
              ) : null}
            </section>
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

          <section className="section section--tight">
            <div className="closing">
              <a className="btn btn--primary btn--big" href="#calculator">
                {calculatorSection?.title ?? "Estimate your Mailchimp bill"}
              </a>
              {hubCta ? (
                <ul className="closing-links">
                  <li>
                    <Link className="quiet-link" href={hubCta.href}>
                      {hubCta.label}
                    </Link>
                  </li>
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
                </ul>
              ) : null}
            </div>
          </section>
        </div>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
