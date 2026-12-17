// Shared computed tier table. Every cell is derived from the same captured
// rate dataset the calculator uses (lib/rates.ts) — no number is written by
// hand — and the capture date is stamped in the caption. The cost guide, the
// homepage price-examples section and the Mailchimp page all render from this
// one component, so there is exactly one place the figures come from.

import Link from "next/link";
import {
  buildQuotes,
  CAPTURED_AT,
  CAPTURED_ON_HEAD_LABEL,
  CAPTURED_ON_LABEL,
  CAPTURE_TABLE,
  KLAVIYO,
  PRICING_URLS,
} from "../../lib/rates";

const TIER_CONTACTS = [500, 2_500, 10_000];
const tierColumns = TIER_CONTACTS.map((contacts) => ({
  contacts,
  quotes: buildQuotes(contacts, null, { sms: false }).lines,
}));
const tierRows = Array.from(new Set(tierColumns[0].quotes.map((q) => q.vendor)))
  .map((vendor) => ({
    vendor,
    cells: tierColumns.map(({ quotes }) => quotes.find((q) => q.vendor === vendor)),
  }))
  .sort(
    (a, b) => (a.cells[0]?.monthly ?? Infinity) - (b.cells[0]?.monthly ?? Infinity),
  );
const fmtMonthly = (value: number) =>
  `$${value.toLocaleString("en-US", { maximumFractionDigits: value % 1 ? 2 : 0 })}`;

const confirmNote =
  "Estimates for planning — confirm the price at the vendor's own checkout. It never changes your price or this site's numbers.";

/** All five platforms, one column per contact tier (the cost guide's table). */
export function TierRatesTable() {
  return (
    <figure className="figure table-figure">
      <div className="table-scroll">
        <table className="data-table">
          <caption>
            The cheapest published plan that fits each contact count, computed from prices
            captured {CAPTURED_ON_HEAD_LABEL} from each vendor&apos;s own pricing page.
          </caption>
          <thead>
            <tr>
              <th scope="col">Platform</th>
              {tierColumns.map(({ contacts }) => (
                <th scope="col" key={contacts}>
                  {contacts.toLocaleString("en-US")} contacts
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {tierRows.map((row) => (
              <tr key={row.vendor}>
                <th scope="row">{row.vendor}</th>
                {row.cells.map((cell, index) => (
                  <td key={tierColumns[index].contacts}>
                    {cell ? `${fmtMonthly(cell.monthly)}/mo` : "—"}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <figcaption className="muted receipt__spread">{confirmNote}</figcaption>
    </figure>
  );
}

/** Mailchimp alone: what 500, 2,500 and 10,000 contacts cost, row per tier. */
export function MailchimpTierTable() {
  const mailchimpRows = tierColumns.map(({ contacts, quotes }) => ({
    contacts,
    quote: quotes.find((q) => q.vendor === "Mailchimp"),
  }));
  const capturedOn = mailchimpRows[0]?.quote?.capturedOn ?? CAPTURED_ON_LABEL;
  return (
    <figure className="figure table-figure">
      <div className="table-scroll">
        <table className="data-table">
          <caption>
            Mailchimp cost by contact count — what 500, 2,500 and 10,000 contacts cost on the
            cheapest published plan that fits, computed from prices captured on{" "}
            <time dateTime={capturedOn}>{capturedOn}</time> from Mailchimp&apos;s own pricing
            page.
          </caption>
          <thead>
            <tr>
              <th scope="col">Contacts on file</th>
              <th scope="col">Cheapest plan that fits</th>
              <th scope="col">Estimated monthly</th>
            </tr>
          </thead>
          <tbody>
            {mailchimpRows.map(({ contacts, quote }) => (
              <tr key={contacts}>
                <th scope="row">{contacts.toLocaleString("en-US")} contacts</th>
                <td>{quote?.plan ?? "—"}</td>
                <td>{quote ? `${fmtMonthly(quote.monthly)}/mo` : "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <figcaption className="muted receipt__spread">{confirmNote}</figcaption>
    </figure>
  );
}

/** Klaviyo alone: the captured plan steps, priced as read, linked to the vendor page. */
export function KlaviyoTierTable() {
  const klaviyoRows = CAPTURE_TABLE.filter((row) => row.vendor === KLAVIYO);
  const vendorUrl = PRICING_URLS[KLAVIYO];
  return (
    <figure className="figure table-figure">
      <div className="table-scroll">
        <table className="data-table">
          <caption>
            Klaviyo plan prices by contact-count tier, read from Klaviyo&apos;s own pricing page
            on <time dateTime={CAPTURED_AT}>{CAPTURED_ON_LABEL}</time>.
          </caption>
          <thead>
            <tr>
              <th scope="col">Plan — captured step</th>
              <th scope="col">Monthly</th>
              <th scope="col">Yearly</th>
            </tr>
          </thead>
          <tbody>
            {klaviyoRows.map((row) => (
              <tr key={row.item}>
                <th scope="row">
                  <a href={vendorUrl} target="_blank" rel="nofollow sponsored noopener">
                    {row.item}
                  </a>
                </th>
                <td>{row.monthly}</td>
                <td>{row.yearly}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <figcaption className="muted receipt__spread">{confirmNote}</figcaption>
    </figure>
  );
}
