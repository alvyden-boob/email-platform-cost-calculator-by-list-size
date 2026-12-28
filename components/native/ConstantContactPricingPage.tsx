// /constant-contact-pricing/ — the Constant Contact price-ladder article.
// Renders the approved copy in content/constant-contact-pricing.json as
// written (no rewording). Same chrome, type, palette and section components
// as /activecampaign-pricing/ — no new look, no new dependency, no tool: this
// page is content over the owner's dated vendor reads. Bodies carry markdown
// links (renderRich renders them); the price ladder renders as equal-width
// cards; the FAQ items render as the site's details list; every tier reads
// directly.

import pageContent from "../../content/constant-contact-pricing.json";
import Link from "next/link";
import { siteConfig as config } from "../../lib/site-config";
import { SiteHeader, SiteFooter } from "../site/SiteChrome";
import { renderRich } from "../site/richText";

type SectionItem = { title?: string; body?: string };
type PageSection = {
  id: string;
  title?: string;
  body?: string;
  items?: SectionItem[];
};
type PageCta = { label: string; href: string; primary?: boolean };
type ConstantContactPageContent = {
  h1: string;
  lastUpdated?: string;
  heroText?: string;
  ctas?: PageCta[];
  sections?: PageSection[];
};

const content = pageContent as unknown as ConstantContactPageContent;
const sections = content.sections ?? [];
const primaryCta =
  (content.ctas ?? []).find((cta) => cta.primary) ?? (content.ctas ?? [])[0];
const quietCta = (content.ctas ?? [])[1];

const paragraphs = (body?: string) =>
  (body ?? "").split(/\n\n+/).filter(Boolean);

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

function FaqItems({ items }: { items: SectionItem[] }) {
  return (
    <div className="faq">
      {items.map((item) => (
        <details key={item.title}>
          <summary>{item.title}</summary>
          <p>{renderRich(item.body ?? "")}</p>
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
      {section.id === "price-ladder" && section.items?.length ? (
        <SectionCards items={section.items} />
      ) : null}
      {section.id === "faq" && section.items?.length ? (
        <FaqItems items={section.items} />
      ) : null}
    </section>
  );
}

export default function ConstantContactPricingPage() {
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
            <PageSectionBlock section={section} key={section.id} />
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
              </ul>
            </div>
          </section>
        </div>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
