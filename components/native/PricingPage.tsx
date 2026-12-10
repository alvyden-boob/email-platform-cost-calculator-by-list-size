// The pricing page, reduced to a plain free notice (owner decision
// 2026-12-09, reaffirmed 2026-12-10: the site is all-free, monetization is
// affiliate commissions only). No plan cards, no price table, no billing
// toggle, no checkout: the page states that every feature is free and links
// back to the calculator.

import pricingContent from "../../content/pricing.json";
import Link from "next/link";
import { siteConfig as config } from "../../lib/site-config";
import { uiStringsFor } from "../../lib/ui-strings";
import { SiteHeader, SiteFooter } from "../site/SiteChrome.tsx";
import { renderRich } from "../site/richText.tsx";

const t = uiStringsFor(config.language);

type FaqItem = { question: string; answer: string };
type PricingCta = { label: string; href: string; primary?: boolean };
type PricingContent = {
  h1: string;
  heroText?: string;
  ctas?: PricingCta[];
  sections?: {
    id: string;
    title?: string;
    body?: string;
    items?: { title: string; body: string }[];
  }[];
  faq?: FaqItem[];
  schema?: Record<string, unknown>;
};

const content = pricingContent as unknown as PricingContent;
const whatsFree = (content.sections ?? []).find((section) => section.id === "whats-free");

export default function PricingPage() {
  const backCta = (content.ctas ?? []).find((cta) => cta.href === "/");
  return (
    <>
      <SiteHeader config={config} />
      <main id="main">
        <div className="container">
          <header className="pricing-hero">
            <h1>{content.h1}</h1>
            <p className="lead">{renderRich(content.heroText ?? "")}</p>
          </header>

          {whatsFree ? (
            <section id="whats-free" className="section">
              <h2 className="panel-title">{whatsFree.title}</h2>
              {whatsFree.body ? <p className="muted">{renderRich(whatsFree.body)}</p> : null}
              <ul className="feature-grid">
                {(whatsFree.items ?? []).map((item) => (
                  <li key={item.title} className="feature-card">
                    <h3>{item.title}</h3>
                    <p>{renderRich(item.body)}</p>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          {content.faq && content.faq.length > 0 ? (
            <section className="section">
              <h2>{t.faqTitle}</h2>
              <div className="pricing-faq-grid">
                <div className="faq">
                  {content.faq.map((item) => (
                    <details key={item.question}>
                      <summary>{item.question}</summary>
                      <p>{renderRich(item.answer)}</p>
                    </details>
                  ))}
                </div>
                <figure className="faq-figure">
                  <img
                    className="duotone"
                    src="/images/derived/coffee-desk-planning.w1440.webp"
                    srcSet="/images/derived/coffee-desk-planning.w480.webp 480w, /images/derived/coffee-desk-planning.w960.webp 960w, /images/derived/coffee-desk-planning.w1440.webp 1440w"
                    sizes="(min-width: 900px) 40vw, 92vw"
                    width={1880}
                    height={1253}
                    alt={t.faqMediaAlt}
                    loading="lazy"
                  />
                  <figcaption>{t.faqMediaCaption}</figcaption>
                </figure>
              </div>
            </section>
          ) : null}

          <section className="section section--tight">
            <h2 className="panel-title">{t.closingTitle}</h2>
            <div className="closing">
              {backCta ? (
                <Link className="btn btn--primary" href={backCta.href}>
                  {backCta.label}
                </Link>
              ) : null}
              <ul className="closing-links">
                {(content.ctas ?? [])
                  .filter((cta) => cta.href !== "/")
                  .map((cta) => (
                    <li key={cta.href}>
                      <Link className="quiet-link" href={cta.href}>
                        {cta.label}
                      </Link>
                    </li>
                  ))}
              </ul>
            </div>
          </section>
        </div>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
