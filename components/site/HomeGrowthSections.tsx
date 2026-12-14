// The homepage's three growth sections. Every figure in them is computed from
// the same captured dataset the calculator (lib/rates.ts and the vendor
// catalogs) uses, so the page cannot drift from the tool: change the dataset
// and these tables change with it. No price is hardcoded here.

import {
  BREVO,
  KIT,
  KLAVIYO,
  MAILERLITE,
  CAPTURE_TABLE,
  CAPTURED_AT,
  CAPTURED_ON_LABEL,
  CAPTURED_ON_LABEL_SECOND,
  KV_PROMO_NOTE,
  PRICING_URLS,
  buildQuotes,
  rateCaptures,
  type QuoteLine,
} from "../../lib/rates";
import { brevoPick } from "../../lib/brevo-catalog";
import { MAILERLITE_COMFORT_TIERS } from "../../lib/mailerlite-catalog";
import { KIT_CREATOR_TIERS } from "../../lib/kit-catalog";

const fmt = (n: number) => n.toLocaleString("en-US");
const usd = (n: number) => `$${fmt(n)}`;
const parseMonthly = (s: string) => Number(s.replace(/[$,]/g, ""));

/** The readable date a vendor's figures were captured on. */
function checkedLabel(checkedOn: string): string {
  return checkedOn === CAPTURED_AT ? CAPTURED_ON_LABEL : CAPTURED_ON_LABEL_SECOND;
}

/* ---------- Section 1: the direct answer ---------- */

/** Free-plan cutoff, taken from the captured table's "$0" row. */
function freeCutoff(vendor: string): string {
  const row = CAPTURE_TABLE.find((r) => r.vendor === vendor && r.monthly === "$0");
  if (!row) return "—";
  return row.item.replace(/^Free[^—]*—\s*/, "");
}

/**
 * The vendor's smallest published paid step. Mailchimp, Brevo and Klaviyo
 * publish their entry tiers in the captured table; MailerLite and Kit's entry
 * steps live in the same catalogs the calculator's picker reads.
 */
function paidEntry(vendor: string): string {
  if (vendor === MAILERLITE) {
    const tier = [...MAILERLITE_COMFORT_TIERS].sort((a, b) => a.monthly - b.monthly)[0];
    return `Comfort — ${fmt(tier.maxSubscribers)}-contact tier (${fmt(tier.includedSends)} emails included) · ${usd(tier.monthly)}/mo`;
  }
  if (vendor === KIT) {
    const step = [...KIT_CREATOR_TIERS].sort((a, b) => a.maxSubscribers - b.maxSubscribers)[0];
    return `Creator — ${fmt(step.maxSubscribers)}-subscriber step · ${usd(step.creatorMonthly)}/mo`;
  }
  const rows = CAPTURE_TABLE.filter((r) => r.vendor === vendor && r.monthly !== "$0");
  const entry = rows.reduce((a, b) => (parseMonthly(b.monthly) < parseMonthly(a.monthly) ? b : a));
  return `${entry.item} · ${usd(parseMonthly(entry.monthly))}/mo`;
}

/** One dated clause for the direct-answer paragraph, from the captured data. */
function datedClause(capture: (typeof rateCaptures)[number]): string {
  const entry = paidEntry(capture.vendor).replace(" · ", " at ");
  return `${capture.vendor}'s free plan stops at ${freeCutoff(
    capture.vendor,
  )}, with paid entry at ${entry} (read ${checkedLabel(capture.checkedOn)})`;
}

export function DirectAnswer() {
  const byDate = new Map<string, string[]>();
  for (const capture of rateCaptures) {
    const label = checkedLabel(capture.checkedOn);
    byDate.set(label, [...(byDate.get(label) ?? []), capture.vendor]);
  }
  const dateParts = [...byDate.entries()].map(([date, vendors]) => `${vendors.join(", ")} on ${date}`);
  return (
    <div>
      <div className="grid grid--2 direct-answer-grid">
        <div>
          <p className="muted">The short answer, checked this month:</p>
          <ul className="muted">
            {rateCaptures.map((capture) => (
              <li key={capture.vendor}>{datedClause(capture)}.</li>
            ))}
          </ul>
        </div>
        <aside className="panel">
          <h3>Why two read dates</h3>
          <p className="muted">
            Vendors publish at different speeds: {dateParts.join("; ")}. The
            table's "Read on" column shows the date behind each row, so an
            older line is easy to spot before you quote it in a budget.
          </p>
        </aside>
      </div>
      <figure className="figure table-figure">
      <div className="ss-scroll">
        <table className="data-table">
          <caption>Free-plan cutoffs and paid entry tiers, as published</caption>
          <thead>
            <tr>
              <th scope="col">Platform</th>
              <th scope="col">Free plan stops at</th>
              <th scope="col">Paid entry tier</th>
              <th scope="col">Read on</th>
            </tr>
          </thead>
          <tbody>
            {rateCaptures.map((capture) => (
              <tr key={capture.vendor}>
                <td>{capture.vendor}</td>
                <td>{freeCutoff(capture.vendor)}</td>
                <td>{paidEntry(capture.vendor)}</td>
                <td>{checkedLabel(capture.checkedOn)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <figcaption className="muted">
        Two rows rest on more than one page read: Mailchimp's free limit was
        corrected to 250 contacts against its live page on 3 December 2026,
        and Kit's paid steps are anchored to independent reviews because its
        pricing page renders the numbers in a JavaScript slider — checkout
        confirms the exact step.
      </figcaption>
      </figure>
    </div>
  );
}

/* ---------- Section 2: the worked receipt at 12,500 / 10,000 ---------- */

const WORKED_CONTACTS = 12_500;
const WORKED_SENDS = 10_000;

/** What the tier the calculator picked covers at the worked list size. */
function coverage(line: QuoteLine): string {
  if (line.vendor === MAILERLITE) {
    const tier = MAILERLITE_COMFORT_TIERS.find(
      (t) => t.maxSubscribers >= WORKED_CONTACTS && t.includedSends >= WORKED_SENDS,
    );
    return tier
      ? `${fmt(tier.maxSubscribers)} contacts; ${fmt(tier.includedSends)} emails included`
      : line.basis;
  }
  if (line.vendor === BREVO) {
    const picked = brevoPick(WORKED_CONTACTS, WORKED_SENDS);
    const cap = picked.detail.match(/up to ([\d,]+) contacts?/)?.[1];
    const band = picked.detail.match(/([\d,]+)-email tier/)?.[1];
    return cap && band
      ? `Up to ${cap} contacts; ${band} emails a month included`
      : picked.detail;
  }
  if (line.vendor === KIT) {
    const lower = [...KIT_CREATOR_TIERS]
      .filter((t) => t.maxSubscribers <= WORKED_CONTACTS)
      .pop();
    const upper = KIT_CREATOR_TIERS.find((t) => t.maxSubscribers > WORKED_CONTACTS);
    return lower && upper
      ? `Sends uncapped; sits between the ${fmt(lower.maxSubscribers)} and ${fmt(upper.maxSubscribers)}-subscriber steps`
      : "Sends uncapped; subscriber steps set the bill";
  }
  if (line.beyondCapture) {
    return `No fixed ceiling at this size — billed in ${line.basis} steps past the captured ones`;
  }
  return `Billed by ${line.basis}`;
}

export function WorkedReceiptTable() {
  const receipt = buildQuotes(WORKED_CONTACTS, WORKED_SENDS);
  const lines = [...receipt.lines].sort((a, b) => a.monthly - b.monthly);
  const spread = lines[lines.length - 1].monthly - lines[0].monthly;
  return (
    <figure className="figure table-figure">
      <div className="ss-scroll">
        <table className="data-table">
          <caption>
            Monthly charge per platform at {fmt(WORKED_CONTACTS)} contacts and{" "}
            {fmt(WORKED_SENDS)} emails, cheapest first
          </caption>
          <thead>
            <tr>
              <th scope="col">Platform · tier</th>
              <th scope="col">Monthly</th>
              <th scope="col">What the tier covers</th>
              <th scope="col">Extra-charge line</th>
              <th scope="col">Promotion note</th>
              <th scope="col">Capture date</th>
              <th scope="col">Vendor page</th>
            </tr>
          </thead>
          <tbody>
            {lines.map((line) => (
              <tr key={line.vendor}>
                <td>
                  {line.vendor} — {line.plan}
                </td>
                <td>
                  {usd(line.monthly)}
                  {line.approximate ? " (estimate)" : ""}
                </td>
                <td>{coverage(line)}</td>
                <td>{line.warning ?? "—"}</td>
                <td>
                  {line.vendor === KLAVIYO && line.monthly > 0 ? KV_PROMO_NOTE : "—"}
                </td>
                <td>{line.capturedOn}</td>
                <td>
                  <a
                    href={PRICING_URLS[line.vendor]}
                    target="_blank"
                    rel="nofollow sponsored noopener"
                  >
                    {new URL(PRICING_URLS[line.vendor]).host}
                  </a>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <figcaption className="muted">
        Computed from the same captured dataset the calculator above uses; at this list size the
        spread between the cheapest and the dearest platform is {usd(spread)} a month. Rows are
        the monthly bill; Brevo, MailerLite and Kit also publish cheaper annual terms — the
        billing-period switch in the calculator re-prices every row for them.
      </figcaption>
    </figure>
  );
}

/* ---------- Section 3: verify on the vendor's own page ---------- */

export function VerifySources() {
  return (
    <figure className="figure table-figure">
      <div className="ss-scroll">
        <table className="data-table">
          <caption>The five vendor pricing pages every figure here traces to</caption>
          <thead>
            <tr>
              <th scope="col">Platform</th>
              <th scope="col">Pricing page</th>
              <th scope="col">Last checked</th>
            </tr>
          </thead>
          <tbody>
            {rateCaptures.map((capture) => (
              <tr key={capture.vendor}>
                <td>{capture.vendor}</td>
                <td>
                  <a
                    href={capture.sourceUrl}
                    target="_blank"
                    rel="nofollow sponsored noopener"
                  >
                    {new URL(capture.sourceUrl).host}
                  </a>
                </td>
                <td>{checkedLabel(capture.checkedOn)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <figcaption className="muted">
        All five links go to the vendors' own official pricing pages, opened in
        a new tab.
      </figcaption>
    </figure>
  );
}
