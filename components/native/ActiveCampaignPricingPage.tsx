// /activecampaign-pricing/ — the ActiveCampaign price-ladder article. Renders
// the approved copy in content/activecampaign-pricing.json in its order, word
// for word; the composition intent puts the preset calculator first, before
// the dated three-plan table. CaptureTable adds only the provenance line: the
// copy's caption carries no date, so the source line states the checked date
// once, machine-readable. The counting photo is the copy's own image with its
// credit link; the FAQ renders as the site's details list.

import pageContent from "../../content/activecampaign-pricing.json";
import Link from "next/link";
import { siteConfig as config } from "../../lib/site-config";
import { SiteHeader, SiteFooter } from "../site/SiteChrome";
import { renderRich } from "../site/richText";
import CaptureTable, { type CaptureTableData } from "../site/CaptureTable";
import LadderQuote from "../site/LadderQuote";

type SectionItem = { title?: string; body?: string };
type PageImage = { src: string; alt: string; credit: string; sourceUrl: string };
type PageSection = {
  id: string;
  title?: string;
  body?: string;
  items?: SectionItem[];
  table?: CaptureTableData;
  image?: PageImage;
};
type FaqItem = { question: string; answer: string };
type PageCta = { label: string; href: string; primary?: boolean };
type ActiveCampaignPageContent = {
  h1: string;
  heroText?: string;
  ctas?: PageCta[];
  sections?: PageSection[];
  faq?: FaqItem[];
};

const content = pageContent as unknown as ActiveCampaignPageContent;
const sections = content.sections ?? [];
const primaryCta = (content.ctas ?? []).find((cta) => cta.primary) ?? (content.ctas ?? [])[0];
const quietCta = (content.ctas ?? [])[1];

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

export default function ActiveCampaignPricingPage() {
  return (
    <>
      <SiteHeader config={config} />
      <main id="main">
        <div className="container platform-page">
          <header className="section section--flush-top">
            <h1>{content.h1}</h1>
            {content.heroText ? <p className="lead">{renderRich(content.heroText)}</p> : null}
          </header>

          {/* The calculator leads: the brief puts the tool before the ladder. */}
          <LadderQuote vendor="activecampaign" />

          {sections.map((section) => (
            <section className="section" id={section.id} key={section.id}>
              <h2 className="panel-title">{section.title}</h2>
              {section.body ? (
                <p className="muted prose-measure">{renderRich(section.body)}</p>
              ) : null}
              {section.table ? (
                <CaptureTable
                  table={section.table}
                  sourceLabel="sidebysend.com's ActiveCampaign pricing comparison"
                />
              ) : null}
              {section.items?.length ? <SectionCards items={section.items} /> : null}
              {section.image ? (
                <figure className="figure media-figure">
                  <img
                    className="duotone"
                    src="/images/derived/planning-notebook.w1440.webp"
                    srcSet="/images/derived/planning-notebook.w480.webp 480w, /images/derived/planning-notebook.w1440.webp 1440w"
                    sizes="(min-width: 981px) 640px, 92vw"
                    width={1880}
                    height={1253}
                    alt={section.image.alt}
                    loading="lazy"
                  />
                  <figcaption>
                    Photo:{" "}
                    <a href={section.image.sourceUrl} target="_blank" rel="noopener">
                      {section.image.credit}
                    </a>
                  </figcaption>
                </figure>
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
                  <Link className="quiet-link" href="/constant-contact-pricing/">
                    Constant Contact pricing: the full price ladder by list size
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
