// /klaviyo-pricing/ — the Klaviyo guide page. Renders the approved copy in
// content/klaviyo-pricing.json as written (no rewording) and hosts the preset
// Klaviyo/Mailchimp/Brevo quote tool. Same chrome, type, palette and section
// components as the rest of the site — no new look, no new dependency. Bodies
// carry markdown links, rendered by renderRich; the vendor-page phrase the
// copy itself names is turned into the link it names.

import pageContent from "../../content/klaviyo-pricing.json";
import Link from "next/link";
import { Fragment } from "react";
import type { ReactNode } from "react";
import { siteConfig as config } from "../../lib/site-config";
import { uiStringsFor } from "../../lib/ui-strings";
import { SiteHeader, SiteFooter } from "../site/SiteChrome";
import { renderRich } from "../site/richText";
import { KlaviyoTierTable } from "../site/TierRatesTable";
import KlaviyoQuote from "../site/KlaviyoQuote";
import { klaviyoQuote, PRICING_URLS, KLAVIYO } from "../../lib/rates";

const t = uiStringsFor(config.language);

type SectionItem = { title?: string; body?: string };
type PageSection = { id: string; title?: string; body?: string; items?: SectionItem[] };
type FaqItem = { question: string; answer: string };
type PageCta = { label: string; href: string; primary?: boolean };
type KlaviyoPageContent = {
  h1: string;
  heroText?: string;
  closingTitle?: string;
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

// Phrases the approved copy itself names, mapped to the pages they point at.
// Exact, case-sensitive, longest first, so no word of the approved copy changes.
const LINK_PHRASES: { phrase: string; href: string; external?: boolean }[] = [
  { phrase: "Klaviyo's own pricing page", href: "https://www.klaviyo.com/pricing", external: true },
];

// The frozen copy links /methodology/, which this site publishes as /updates/;
// the label stays as written, only the link target is resolved to the live page.
function resolveHrefs(text: string): string {
  return text.replace("](/methodology/)", "](/updates/)");
}

function linkify(text: string): ReactNode[] {
  const source = resolveHrefs(text);
  const nodes: ReactNode[] = [];
  let rest = source;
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
        <a key={key} href={phrase.href} target="_blank" rel="nofollow sponsored noopener">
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

// The worked example: 12,500 contacts, email only, run through the exact
// klaviyoQuote path the calculator uses — the figure is computed, never typed.
const workedExample = klaviyoQuote(12_500, 0, false);
const fmtMoney = (value: number) => `$${value.toLocaleString("en-US")}`;

function WorkedExampleBill() {
  return (
    <figure className="figure table-figure">
      <div className="table-scroll">
        <table className="data-table">
          <caption>
            The 12,500-contact bill — computed from the captured Klaviyo tiers, email only.
          </caption>
          <tbody>
            <tr>
              <th scope="row">Plan</th>
              <td>{workedExample.plan}</td>
            </tr>
            <tr>
              <th scope="row">Estimated monthly</th>
              <td>{fmtMoney(workedExample.monthly)}/mo</td>
            </tr>
            <tr>
              <th scope="row">Yearly</th>
              <td>{fmtMoney(workedExample.yearly)} (monthly × 12)</td>
            </tr>
            <tr>
              <th scope="row">Stamp</th>
              <td>{workedExample.stamps.join(" · ")}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <figcaption className="muted receipt__spread">
        {workedExample.warning ? `${workedExample.warning} ` : ""}
        {workedExample.notes.join(" ")} Source:{" "}
        <a href={PRICING_URLS[KLAVIYO]} target="_blank" rel="nofollow sponsored noopener">
          Klaviyo&apos;s own pricing page
        </a>
        , checked {workedExample.capturedOn}.
      </figcaption>
    </figure>
  );
}

function SectionCards({ items }: { items: SectionItem[] }) {
  return (
    <div className="grid grid--2">
      {items.map((item) => (
        <div className="card" key={item.title}>
          <h3>{item.title}</h3>
          <p className="muted">{renderRich(resolveHrefs(item.body ?? ""))}</p>
        </div>
      ))}
    </div>
  );
}

function PageSectionBlock({ section }: { section: PageSection }) {
  return (
    <section className="section" id={section.id}>
      <h2 className="panel-title">{section.title}</h2>
      {section.body ? <p className="muted prose-measure">{linkify(section.body)}</p> : null}
      {section.id === "plan-tiers" ? <KlaviyoTierTable /> : null}
      {section.id === "worked-example" ? <WorkedExampleBill /> : null}
      {section.id === "calculator" ? <KlaviyoQuote /> : null}
      {section.items?.length ? <SectionCards items={section.items} /> : null}
    </section>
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
            {content.heroText ? <p className="lead">{linkify(content.heroText)}</p> : null}
          </header>

          {sections.map((section) => (
            <Fragment key={section.id}>
              <PageSectionBlock section={section} />
            </Fragment>
          ))}

          {content.faq?.length ? (
            <section className="section">
              <h2>{t.faqTitle}</h2>
              <div className="faq">
                {content.faq.map((item) => (
                  <details key={item.question}>
                    <summary>{item.question}</summary>
                    <p>{renderRich(resolveHrefs(item.answer))}</p>
                  </details>
                ))}
              </div>
            </section>
          ) : null}

          <section className="section section--tight">
            {content.closingTitle ? (
              <h2 className="panel-title">{content.closingTitle}</h2>
            ) : null}
            <div className="closing">
              <a className="btn btn--primary btn--big" href="#calculator">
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
