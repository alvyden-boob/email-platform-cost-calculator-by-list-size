// /cheaper-alternative-to-mailchimp/ — the switch-after-surprise compare page.
// Renders the approved copy in content/cheaper-alternative-to-mailchimp.json
// as written (no rewording); the markdown links the copy itself carries are
// rendered as the links they point at. Same chrome, type, palette and section
// components as /email-marketing-cost-comparison/ — no new look, no new
// dependency, no tool of its own: it names the cheapest workable platform per
// tier, warns about peak-contact billing, counts migration cost, and channels
// readers into the free calculator.

import pageContent from "../../content/cheaper-alternative-to-mailchimp.json";
import Link from "next/link";
import { siteConfig as config } from "../../lib/site-config";
import { uiStringsFor } from "../../lib/ui-strings";
import { SiteHeader, SiteFooter } from "../site/SiteChrome";
import { renderRich } from "../site/richText";
import { TierRatesTable } from "../site/TierRatesTable";

const t = uiStringsFor(config.language);

type SectionItem = { title?: string; body?: string };
type PageSection = {
  id: string;
  title?: string;
  body?: string;
  items?: SectionItem[];
  ratesTable?: boolean;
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

// TOC anchors promised for this page, rendered on the equivalent section so
// every jump link lands on the section that answers it (copy unchanged; the
// section keeps its own id).
const sectionAnchors: Record<string, string> = {
  "who-should-leave": "why-mailchimp-bills-surprises",
  "monthly-cost-conclusions": "cheapest-at-your-size",
  "who-each-alternative-fits": "side-by-side-verified",
  "beyond-price": "true-cost-of-switching",
  "check-your-bill": "compute-your-own-savings",
};

export default function CheaperAlternativePage() {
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
              {sectionAnchors[section.id] ? (
                <span id={sectionAnchors[section.id]} aria-hidden="true" />
              ) : null}
              <h2 className="panel-title">{section.title}</h2>
              {section.body ? (
                <p className="muted">{renderRich(section.body)}</p>
              ) : null}
              {section.ratesTable ? <TierRatesTable /> : null}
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
                    <Link className="quiet-link" href="/how-much-does-email-marketing-cost/">
                      Email marketing cost: the full guide to what drives the bill
                    </Link>
                  </li>
                  <li>
                    <Link className="quiet-link" href="/klaviyo-pricing/">
                      Klaviyo pricing: what you actually pay, by contact count
                    </Link>
                  </li>
                  <li>
                    <Link className="quiet-link" href="/activecampaign-pricing/">
                      ActiveCampaign pricing: the full price ladder by list size
                    </Link>
                  </li>
                  <li>
                    <Link className="quiet-link" href="/constant-contact-pricing/">
                      Constant Contact pricing: the full price ladder by list size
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
