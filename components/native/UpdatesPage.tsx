// The price-change log: every dated capture and correction, typeset as the
// dated receipt cards the calculator prints. Content lives in
// content/updates.json; this page only renders it in the dated-receipt
// identity (a date stamp, a kind stamp, one vendor per entry, sources cited).

import updatesRaw from "../../content/updates.json";
import { CAPTURED_AT, CAPTURE_TABLE, rateCaptures } from "../../lib/rates";
import { siteConfig as config } from "../../lib/site-config";
import { SiteHeader, SiteFooter } from "../site/SiteChrome.tsx";
import { CaptureTable, type CaptureDataset } from "../site/CaptureTable";
import { uiStringsFor } from "../../lib/ui-strings";
import { splitSentences } from "../site/richText";

const captureDataset: CaptureDataset = {
  columns: ["Platform", "Captured step", "Monthly", "Yearly"],
  rows: CAPTURE_TABLE.map((row) => [row.vendor, row.item, row.monthly, row.yearly]),
  lastCheckedAt: CAPTURED_AT,
};

const captureSources = rateCaptures.map((capture) => ({
  label: `${capture.vendor} pricing`,
  href: capture.sourceUrl,
}));

type UpdatesSource = { label: string; url: string };
type UpdatesEntry = {
  date: string;
  kind: string;
  vendor: string;
  heading: string;
  body: string;
  sources?: UpdatesSource[];
};
type UpdatesContent = {
  h1: string;
  lede?: string;
  intro?: string[];
  kindLabels?: Record<string, string>;
  entries?: UpdatesEntry[];
  howWeTrack?: { heading: string; body: string };
  trackMedia?: { src: string; alt: string; caption: string };
};

const content = updatesRaw as unknown as UpdatesContent;

function humanDate(iso: string): string {
  return new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}

export default function UpdatesPage() {
  const entries = content.entries ?? [];
  const t = uiStringsFor(config.language);
  return (
    <>
      <SiteHeader config={config} />
      <main id="main">
        <div className="container updates-shell">
          <header className="pricing-hero">
            <h1>{content.h1}</h1>
            {content.lede ? <p className="lead updates-measure">{content.lede}</p> : null}
            {(content.intro ?? []).map((paragraph) => (
              <p className="muted updates-measure" key={paragraph.slice(0, 24)}>
                {renderCopy(paragraph)}
              </p>
            ))}
          </header>
          <section className="section section--tight">
            <h2 className="panel-title">The dated captures behind every receipt</h2>
            <CaptureTable dataset={captureDataset} strings={t} sources={captureSources} />
          </section>
          <ol className="updates-log">
            {entries.map((entry) => (
              <li
                key={`${entry.date}-${entry.vendor}-${entry.heading.slice(0, 16)}`}
                className="updates-entry"
              >
                <div className="updates-entry__head">
                  <span className="updates-entry__date">{humanDate(entry.date)}</span>
                  <span className="stamp">{(content.kindLabels ?? {})[entry.kind] ?? entry.kind}</span>
                  <span className="updates-entry__vendor">{entry.vendor}</span>
                </div>
                <h2 className="updates-entry__heading">{entry.heading}</h2>
                {splitSentences(entry.body).map((paragraph, index) => (
                  <p className="updates-measure" key={index}>
                    {renderCopy(paragraph)}
                  </p>
                ))}
                {entry.sources?.length ? (
                  <p className="updates-entry__sources">
                    {entry.sources.map((source, index) => (
                      <span key={source.url}>
                        {index > 0 ? " · " : ""}
                        <a href={source.url} rel="noopener">
                          {source.label}
                        </a>
                      </span>
                    ))}
                  </p>
                ) : null}
              </li>
            ))}
          </ol>
          <p className="updates-measure muted updates-related">
            The calculator prints these figures on every receipt:{" "}
            <a href="/">open the cost calculator</a>. Mailchimp only? The{" "}
            <a href="/platforms/mailchimp-pricing-calculator/">
              Mailchimp pricing calculator
            </a>{" "}
            runs the same dated figures preset to that one platform. Pricing
            your first list? The guide to{" "}
            <a href="/how-much-does-email-marketing-cost/">
              email marketing cost
            </a>{" "}
            starts from your list size, not from any one vendor.
          </p>
          {content.howWeTrack?.body ? (
            <section className="updates-how prose-split">
              <div>
                <h2 className="panel-title">{content.howWeTrack.heading}</h2>
                <p className="updates-measure">{renderCopy(content.howWeTrack.body)}</p>
                <p className="updates-measure muted">
                  The calculator prints these figures on every receipt:{" "}
                  <a href="/">open the cost calculator</a>. Mailchimp only? The{" "}
                  <a href="/platforms/mailchimp-pricing-calculator/">
                    Mailchimp pricing calculator
                  </a>{" "}
                  runs the same dated figures preset to that one platform. Pricing
                  your first list? The guide to{" "}
                  <a href="/how-much-does-email-marketing-cost/">
                    email marketing cost
                  </a>{" "}
                  starts from your list size, not from any one vendor.
                </p>
              </div>
              {content.trackMedia ? (
                <figure className="figure media-figure">
                  <img
                    src={`${content.trackMedia.src}.w1440.webp`}
                    srcSet={`${content.trackMedia.src}.w480.webp 480w, ${content.trackMedia.src}.w960.webp 960w, ${content.trackMedia.src}.w1440.webp 1440w`}
                    sizes="(min-width: 900px) 420px, 92vw"
                    alt={content.trackMedia.alt}
                    loading="lazy"
                  />
                  <figcaption>{content.trackMedia.caption}</figcaption>
                </figure>
              ) : null}
            </section>
          ) : null}
        </div>
      </main>
      <SiteFooter config={config} />
    </>
  );
}


function renderCopy(value: string) {
  const text = String(value ?? "");
  const chunks = text.split(/(\*\*[^*]+\*\*|\[[^\]]+\]\([^)\s]+\))/g);
  return chunks.map((chunk, index) => {
    const bold = /^\*\*([^*]+)\*\*$/.exec(chunk);
    if (bold) return <strong key={index}>{bold[1]}</strong>;
    const link = /^\[([^\]]+)\]\(([^)\s]+)\)$/.exec(chunk);
    if (!link) return chunk;
    const label = link[1];
    const href = link[2];
    if (href.startsWith("https://")) {
      return <a key={index} href={href} data-prose-link="" rel="nofollow noopener" target="_blank">{label}</a>;
    }
    return <a key={index} href={href} data-prose-link="">{label}</a>;
  });
}
