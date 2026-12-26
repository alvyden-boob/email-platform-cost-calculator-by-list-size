// /email-marketing-cost-comparison/ — the cross-platform compare page. Renders
// the approved copy in content/email-marketing-cost-comparison.json as written
// (no rewording); the paths and phrases the copy itself names are turned into
// the links they point at — the words are untouched. Same chrome, type, palette
// and section components as /how-much-does-email-marketing-cost/ — no new
// look, no new dependency, no tool of its own: it channels readers into the
// free calculator.

import pageContent from "../../content/email-marketing-cost-comparison.json";
import Link from "next/link";
import type { ReactNode } from "react";
import { siteConfig as config } from "../../lib/site-config";
import { uiStringsFor } from "../../lib/ui-strings";
import { SiteHeader, SiteFooter } from "../site/SiteChrome";
import { renderRich } from "../site/richText";

const t = uiStringsFor(config.language);

type SectionItem = { title?: string; body?: string };
type PageSection = {
  id: string;
  title?: string;
  body?: string;
  items?: SectionItem[];
};
type FaqItem = { question: string; answer: string };
type PageCta = { label: string; href: string };
type CompareContent = {
  h1: string;
  lastUpdated?: string;
  heroText?: string;
  ctas?: PageCta[];
  sections?: PageSection[];
  faq?: FaqItem[];
};

const content = pageContent as unknown as CompareContent;
const sections = content.sections ?? [];
const primaryCta = (content.ctas ?? [])[0];
const secondaryCta = (content.ctas ?? [])[1];

// Phrases the copy itself names, mapped to the pages they point at. Exact,
// case-sensitive, longest first, so no word of the approved copy changes.
const LINK_PHRASES: { phrase: string; href: string }[] = [
  {
    phrase: "/platforms/mailchimp-pricing-calculator/",
    href: "/platforms/mailchimp-pricing-calculator/",
  },
  {
    phrase: "/how-much-does-email-marketing-cost/",
    href: "/how-much-does-email-marketing-cost/",
  },
  { phrase: "the calculator", href: "/" },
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
      <Link key={key} href={phrase.href}>
        {phrase.phrase}
      </Link>,
    );
    key += 1;
    rest = rest.slice(best.at + phrase.phrase.length);
  }
  return nodes;
}

export default function EmailCostComparisonPage() {
  return (
    <>
      <SiteHeader config={config} />
      <main id="main">
        <div className="container">
          <header className="pricing-hero">
            <h1>{content.h1}</h1>
            {content.heroText ? (
              <p className="lead">{renderRich(content.heroText)}</p>
            ) : null}
            {content.lastUpdated ? (
              <p className="muted">
                Last updated{" "}
                <time dateTime={content.lastUpdated}>
                  {new Date(`${content.lastUpdated}T00:00:00Z`).toLocaleDateString("en-GB", {
                    day: "numeric",
                    month: "long",
                    year: "numeric",
                    timeZone: "UTC",
                  })}
                </time>
              </p>
            ) : null}
          </header>

          {sections.map((section) => (
            <section className="section" id={section.id} key={section.id}>
              <h2 className="panel-title">{section.title}</h2>
              {section.body ? <p className="muted">{linkify(section.body)}</p> : null}
              {section.items?.length ? (
                <div className="grid grid--2">
                  {section.items.map((item) => (
                    <div className="card" key={item.title}>
                      <h3>{item.title}</h3>
                      <p className="muted">{linkify(item.body ?? "")}</p>
                    </div>
                  ))}
                </div>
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
                    <p>{linkify(item.answer)}</p>
                  </details>
                ))}
              </div>
            </section>
          ) : null}

          <section className="section section--tight">
            <div className="closing">
              {primaryCta ? (
                <Link className="btn btn--primary btn--big" href={primaryCta.href}>
                  {primaryCta.label}
                </Link>
              ) : null}
              {secondaryCta ? (
                <ul className="closing-links">
                  <li>
                    <Link className="quiet-link" href={secondaryCta.href}>
                      {secondaryCta.label}
                    </Link>
                  </li>
                  <li>
                    <Link className="quiet-link" href="/email-marketing-budget/">
                      Email marketing budget: how to plan and set one
                    </Link>
                  </li>
                  <li>
                    <Link className="quiet-link" href="/cheaper-alternative-to-mailchimp/">
                      The cheaper alternative to Mailchimp at your list size
                    </Link>
                  </li>
                  <li>
                    <Link className="quiet-link" href="/how-much-does-email-marketing-cost/">
                      Email marketing cost: the full guide to what drives the bill
                    </Link>
                  </li>
                  <li>
                    <Link className="quiet-link" href="/klaviyo-pricing/">
                      Klaviyo pricing: what you actually pay, by contact count
                    </Link>
                  </li>
                </ul>
              ) : (
                <ul className="closing-links">
                  <li>
                    <Link className="quiet-link" href="/email-marketing-budget/">
                      Email marketing budget: how to plan and set one
                    </Link>
                  </li>
                  <li>
                    <Link className="quiet-link" href="/cheaper-alternative-to-mailchimp/">
                      The cheaper alternative to Mailchimp at your list size
                    </Link>
                  </li>
                  <li>
                    <Link className="quiet-link" href="/how-much-does-email-marketing-cost/">
                      Email marketing cost: the full guide to what drives the bill
                    </Link>
                  </li>
                  <li>
                    <Link className="quiet-link" href="/klaviyo-pricing/">
                      Klaviyo pricing: what you actually pay, by contact count
                    </Link>
                  </li>
                </ul>
              )}
            </div>
          </section>
        </div>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
