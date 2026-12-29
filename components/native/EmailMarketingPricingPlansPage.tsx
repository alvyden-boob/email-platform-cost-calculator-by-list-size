// /email-marketing-pricing-plans/ — the cross-platform per-tier pricing
// article. Renders the approved copy in
// content/email-marketing-pricing-plans.json as written (no rewording).
// Same chrome, type, palette and section components as
// /constant-contact-pricing/. Dated manual reads (Constant Contact $12,
// ActiveCampaign Starter $19 — 29 December 2026) live in the approved copy;
// every figure this site already computes is rendered from lib/rates.ts and
// the vendor catalogs (brevo-catalog.ts, mailerlite-catalog.ts) the
// calculator itself quotes from — the page never retypes a computed number.

import pageContent from "../../content/email-marketing-pricing-plans.json";
import Link from "next/link";
import { siteConfig as config } from "../../lib/site-config";
import { SiteHeader, SiteFooter } from "../site/SiteChrome";
import { renderRich } from "../site/richText";
import { CAPTURE_TABLE, MAILCHIMP, PRICING_URLS } from "../../lib/rates";
import { KlaviyoTierTable } from "../site/TierRatesTable";
import {
  BREVO_BASE,
  BREVO_PRO,
  BREVO_FREE_MONTHLY,
} from "../../lib/brevo-catalog";
import {
  MAILERLITE_FREE,
  MAILERLITE_COMFORT,
  MAILERLITE_COMFORT_TIERS,
  MAILERLITE_POWER,
  mailerlitePick,
} from "../../lib/mailerlite-catalog";

type SectionItem = { title?: string; body?: string };
type PageSection = {
  id: string;
  title?: string;
  body?: string;
  items?: SectionItem[];
};
type PageCta = { label: string; href: string; primary?: boolean };
type PricingPlansPageContent = {
  h1: string;
  lastUpdated?: string;
  heroText?: string;
  ctas?: PageCta[];
  sections?: PageSection[];
};

const content = pageContent as unknown as PricingPlansPageContent;
const sections = content.sections ?? [];
const primaryCta =
  (content.ctas ?? []).find((cta) => cta.primary) ?? (content.ctas ?? [])[0];
const quietCta = (content.ctas ?? [])[1];

const paragraphs = (body?: string) =>
  (body ?? "").split(/\n\n+/).filter(Boolean);

const fmt = (value: number) => `$${value.toLocaleString("en-US")}`;

// Each platform section's CTA links to that platform's page on this site.
const SECTION_LINKS: Record<string, { href: string; label: string }> = {
  "mailchimp-plans": {
    href: "/platforms/mailchimp-pricing-calculator/",
    label: "Mailchimp pricing calculator",
  },
  "constant-contact-plans": {
    href: "/constant-contact-pricing/",
    label: "Constant Contact pricing: the full price ladder",
  },
  "activecampaign-plans": {
    href: "/activecampaign-pricing/",
    label: "ActiveCampaign pricing: the full price ladder",
  },
  "brevo-plans": {
    href: "/",
    label: "Price Brevo at your list size",
  },
  "mailerlite-plans": {
    href: "/",
    label: "Price MailerLite at your list size",
  },
  "klaviyo-plans": {
    href: "/klaviyo-pricing/",
    label: "Klaviyo pricing: plans, costs and billing",
  },
};

type TierRow = { plan: string; includes: string; monthly: string; yearly: string };

function TierTable({
  caption,
  rows,
  sourceHref,
  sourceName,
  sourceNote,
}: {
  caption: string;
  rows: TierRow[];
  sourceHref: string;
  sourceName: string;
  sourceNote: string;
}) {
  return (
    <figure className="figure table-figure">
      <div className="table-scroll">
        <table className="data-table">
          <caption>{caption}</caption>
          <thead>
            <tr>
              <th scope="col">Plan</th>
              <th scope="col">What it includes</th>
              <th scope="col">Monthly</th>
              <th scope="col">Yearly</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.plan + row.includes}>
                <th scope="row">{row.plan}</th>
                <td>{row.includes}</td>
                <td>{row.monthly}</td>
                <td>{row.yearly}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <figcaption className="muted receipt__spread">
        Source:{" "}
        <a href={sourceHref} target="_blank" rel="nofollow sponsored noopener">
          {sourceName}
        </a>{" "}
        — {sourceNote}. The same data the calculator quotes.
      </figcaption>
    </figure>
  );
}

// Mailchimp: the captured steps from lib/rates.ts, rendered — never retyped —
// plus Premium, which has no dated capture on this site (no number is printed).
const mailchimpRows: TierRow[] = [
  ...CAPTURE_TABLE.filter((row) => row.vendor === MAILCHIMP).map((row) => ({
    plan: row.item.split(" — ")[0],
    includes: row.item.split(" — ").slice(1).join(" — ") || "—",
    monthly: row.monthly,
    yearly: row.yearly,
  })),
  {
    plan: "Premium",
    includes:
      "unlimited contacts, phone support and advanced audience features — not captured on this site yet",
    monthly: "—",
    yearly: "—",
  },
];

// Brevo: plan bases straight from Brevo's own machine-readable catalog.
const brevoRows: TierRow[] = [
  {
    plan: "Free",
    includes: `300 emails a day (about ${BREVO_FREE_MONTHLY.toLocaleString("en-US")} emails a month)`,
    monthly: "$0",
    yearly: "$0",
  },
  {
    plan: BREVO_BASE.starter.label,
    includes: "plan base; send volume adds a credit band on top",
    monthly: fmt(BREVO_BASE.starter.monthly),
    yearly: fmt(BREVO_BASE.starter.yearly),
  },
  {
    plan: BREVO_BASE.standard.label,
    includes: "plan base; send volume adds a credit band on top",
    monthly: fmt(BREVO_BASE.standard.monthly),
    yearly: fmt(BREVO_BASE.standard.yearly),
  },
  {
    plan: BREVO_PRO.label,
    includes: `up to ${BREVO_PRO.contactLimit.toLocaleString("en-US")} contacts, ${BREVO_PRO.includedEmails.toLocaleString("en-US")} emails included`,
    monthly: fmt(BREVO_PRO.monthly),
    yearly: fmt(BREVO_PRO.yearly),
  },
];

// MailerLite: tiers computed from MailerLite's own pricing catalog — Comfort
// rows straight from the catalog table, Power rows via the calculator's own
// mailerlitePick path (no monthly send cap → the Power plan is the pick).
const mailerliteRows: TierRow[] = [
  {
    plan: MAILERLITE_FREE.label,
    includes: `${MAILERLITE_FREE.maxSubscribers} subscribers · ${MAILERLITE_FREE.maxSends.toLocaleString("en-US")} emails a month · ${MAILERLITE_FREE.seats} seats · ${MAILERLITE_FREE.note}`,
    monthly: "$0",
    yearly: "$0",
  },
  ...MAILERLITE_COMFORT_TIERS.map((tier) => ({
    plan: `${MAILERLITE_COMFORT.label} — up to ${tier.maxSubscribers.toLocaleString("en-US")} subscribers`,
    includes: `${tier.includedSends.toLocaleString("en-US")} emails a month included (10× the subscriber ceiling)`,
    monthly: fmt(tier.monthly),
    yearly: `${fmt(Math.round(tier.monthly * MAILERLITE_COMFORT.annualFactor))} (annual billing, 10% off)`,
  })),
  ...[500, 2_500, 10_000].map((subscribers) => {
    const pick = mailerlitePick(subscribers, Number.POSITIVE_INFINITY);
    return {
      plan: `${MAILERLITE_POWER.label} — ${subscribers.toLocaleString("en-US")} subscribers`,
      includes: `${MAILERLITE_POWER.note}`,
      monthly: fmt(pick.monthly),
      yearly: `${fmt(pick.yearly)} (monthly × 12 — MailerLite publishes no annual price for Power)`,
    };
  }),
];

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
  const sectionLink = SECTION_LINKS[section.id];
  return (
    <section className="section" id={section.id}>
      <h2 className="panel-title">{section.title}</h2>
      {paragraphs(section.body).map((text, index) => (
        <p className="muted prose-measure" key={index}>
          {renderRich(text)}
        </p>
      ))}
      {section.id === "mailchimp-plans" ? (
        <TierTable
          caption="Mailchimp tiers — captured steps (first 12 months on paid plans), dated 2–3 December 2026."
          rows={mailchimpRows}
          sourceHref={PRICING_URLS[MAILCHIMP] ?? "https://mailchimp.com/pricing/"}
          sourceName="mailchimp.com/pricing/"
          sourceNote="steps captured 2–3 December 2026; Premium has no dated capture on this site, so its row prints no figure"
        />
      ) : null}
      {section.id === "brevo-plans" ? (
        <TierTable
          caption="Brevo plan bases, from Brevo's own machine-readable pricing catalog."
          rows={brevoRows}
          sourceHref={PRICING_URLS["Brevo"] ?? "https://www.brevo.com/pricing/"}
          sourceName="brevo.com/pricing.md"
          sourceNote="generated from Brevo's pricing API on 29 September 2026, fetched 3 December 2026; each paid bill adds the credit band that covers your send volume"
        />
      ) : null}
      {section.id === "mailerlite-plans" ? (
        <TierTable
          caption="MailerLite tiers, computed from MailerLite's own machine-readable pricing catalog."
          rows={mailerliteRows}
          sourceHref={
            PRICING_URLS["MailerLite"] ?? "https://www.mailerlite.com/pricing"
          }
          sourceName="mailerlite.com/pricing.md"
          sourceNote="catalog updated 8 September 2026, checked 9 December 2026; Comfort bills by subscriber tier, Power has no monthly send cap"
        />
      ) : null}
      {section.id === "klaviyo-plans" ? <KlaviyoTierTable /> : null}
      {sectionLink ? (
        <p>
          <Link className="quiet-link" href={sectionLink.href}>
            {sectionLink.label}
          </Link>
        </p>
      ) : null}
      {section.id === "faq" && section.items?.length ? (
        <FaqItems items={section.items} />
      ) : null}
    </section>
  );
}

export default function EmailMarketingPricingPlansPage() {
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
                  {new Date(`${content.lastUpdated}T00:00:00Z`).toLocaleDateString(
                    "en-GB",
                    {
                      day: "numeric",
                      month: "long",
                      year: "numeric",
                      timeZone: "UTC",
                    },
                  )}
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
                <li>
                  <Link className="quiet-link" href="/constant-contact-pricing/">
                    Constant Contact pricing: the full price ladder
                  </Link>
                </li>
                <li>
                  <Link className="quiet-link" href="/activecampaign-pricing/">
                    ActiveCampaign pricing: the full price ladder
                  </Link>
                </li>
                <li>
                  <Link className="quiet-link" href="/klaviyo-pricing/">
                    Klaviyo pricing: plans, costs and billing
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
