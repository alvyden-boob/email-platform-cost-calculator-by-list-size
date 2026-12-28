"use client";

// The three-platform preset quote tool for /klaviyo-pricing/ — the approved
// copy's calculator promise: Klaviyo, Mailchimp and Brevo priced together at
// the visitor's own numbers. Same dated arithmetic as the hub calculator
// (lib/rates.ts, buildQuotes) and the same tool classes and states as the
// Mailchimp and ladder presets: empty -> sample -> result, or validation_error.
// The typed numbers live in their own state and are never reset by another
// action on the page (the input-reset trap from the hub calculator must not
// come back here).

import { useState } from "react";
import Link from "next/link";
import {
  CONTACTS_MAX,
  SENDS_MAX,
  buildQuotes,
  PRICING_URLS,
  type QuoteLine,
} from "../../lib/rates";
import { formatPrice } from "../../lib/ui-strings";

const PRESET_VENDORS = ["Klaviyo", "Mailchimp", "Brevo"];

const EXAMPLE = { contacts: "12,500", sends: "10,000" };

// The sample outcome sits in the receipt before any run: the real estimate for
// the example's numbers, produced by the same buildQuotes path the button
// runs, so what the visitor sees is exactly what "Try an example" reproduces.
const SAMPLE_RECEIPT = presetQuotes(buildQuotes(12_500, 10_000));

function presetQuotes(receipt: { lines: QuoteLine[] }): QuoteLine[] {
  return receipt.lines
    .filter((line) => PRESET_VENDORS.includes(line.vendor))
    .sort((a, b) => a.monthly - b.monthly);
}

function parseCount(raw: string): number | null {
  const value = Number(raw.replace(/,/g, "").trim());
  return Number.isFinite(value) && value >= 0 && Number.isInteger(value) ? value : null;
}

// One receipt row, shared by the live estimate and the sample: the vendor
// (linked to its own pricing page, nofollow sponsored), its plan, the warn
// when the platform bills on a different lever, the dotted leader, and the
// month and year figures with their stamps and notes.
function QuoteLines({ lines }: { lines: QuoteLine[] }) {
  return (
    <ol className="receipt__rows">
      {lines.map((line) => (
        <li className="receipt-row" key={line.vendor}>
          <div className="receipt-row__main">
            <span className="receipt-row__vendor">
              <a href={PRICING_URLS[line.vendor]} target="_blank" rel="nofollow sponsored noopener">
                {line.vendor}
              </a>
            </span>
            <span className="receipt-row__plan">{line.plan} plan</span>
            {line.warning ? <span className="receipt-row__warn">{line.warning}</span> : null}
          </div>
          <span className="receipt-row__leader" aria-hidden="true" />
          <div className="receipt-row__figures">
            <span className="receipt-row__amount">
              {formatPrice(line.monthly, "USD", "en")}
              <small>/mo</small>
            </span>{" "}
            <span className="receipt-row__amount">
              {formatPrice(line.yearly, "USD", "en")}
              <small>/yr</small>
            </span>
            <span className="receipt-row__stamps">
              {line.stamps.map((stamp) => (
                <span className="stamp" key={stamp}>
                  {stamp}
                </span>
              ))}
            </span>
          </div>
          {line.notes.length ? (
            <ul className="receipt__notices" aria-label={`Notes on the ${line.vendor} figure`}>
              {line.notes.map((note) => (
                <li key={note}>{note}</li>
              ))}
            </ul>
          ) : null}
        </li>
      ))}
    </ol>
  );
}

function receiptMethod(lines: QuoteLine[]): string {
  return `${lines
    .map((line) => `${line.vendor} — ${line.basis}`)
    .join("; ")}. Ranked cheapest first; every row stamps its own check date.`;
}

export default function KlaviyoQuote() {
  const [contacts, setContacts] = useState("");
  const [sends, setSends] = useState("");
  const [lines, setLines] = useState<QuoteLine[] | null>(null);
  const [notices, setNotices] = useState<string[]>([]);
  const [error, setError] = useState("");
  const [dataState, setDataState] = useState<"empty" | "result" | "validation_error">("empty");

  const contactsInvalid = dataState === "validation_error" && parseCount(contacts) === null;
  const sendsInvalid = dataState === "validation_error" && parseCount(sends) === null;
  const inputsReady = parseCount(contacts) !== null && parseCount(sends) !== null;

  function calculate(contactsRaw = contacts, sendsRaw = sends): void {
    const contactsValue = parseCount(contactsRaw);
    const sendsValue = parseCount(sendsRaw);
    if (contactsValue === null || sendsValue === null) {
      setError("Enter your contact count and your monthly email volume as whole numbers.");
      setDataState("validation_error");
      (contactsValue === null
        ? document.getElementById("kq-contacts")
        : document.getElementById("kq-sends")
      )?.focus();
      return;
    }
    if (contactsValue > CONTACTS_MAX || sendsValue > SENDS_MAX) {
      setError(
        `This tool covers the platforms' self-serve bands: up to ${CONTACTS_MAX.toLocaleString("en-US")} contacts and ${SENDS_MAX.toLocaleString("en-US")} emails a month.`,
      );
      setDataState("validation_error");
      return;
    }
    setError("");
    const receipt = buildQuotes(contactsValue, sendsValue);
    setLines(presetQuotes(receipt));
    setNotices(receipt.notices);
    setDataState("result");
  }

  return (
    <section
      className="tool"
      id="klaviyo-calculator"
      aria-label="Klaviyo, Mailchimp and Brevo pricing calculator"
      data-state={dataState}
    >
      <div className="tool__grid">
        <form
          className="tool__inputs panel"
          aria-label="Klaviyo, Mailchimp and Brevo pricing calculator"
          onSubmit={(event) => {
            event.preventDefault();
            calculate();
          }}
        >
          <div className="field">
            <label className="field-label" htmlFor="kq-contacts">
              Contacts on your list
            </label>
            <input
              id="kq-contacts"
              name="contacts"
              className="input"
              type="text"
              inputMode="numeric"
              autoComplete="off"
              placeholder="e.g. 2,500"
              value={contacts}
              aria-invalid={contactsInvalid}
              onChange={(event) => setContacts(event.target.value)}
            />
            <p className="field-hint">
              Klaviyo bills every active profile you store; Mailchimp bills every contact.
            </p>
          </div>
          <div className="field">
            <label className="field-label" htmlFor="kq-sends">
              Emails you send each month
            </label>
            <input
              id="kq-sends"
              name="sends"
              className="input"
              type="text"
              inputMode="numeric"
              autoComplete="off"
              placeholder="e.g. 2,000"
              value={sends}
              aria-invalid={sendsInvalid}
              onChange={(event) => setSends(event.target.value)}
            />
            <p className="field-hint">
              Sends set the tier caps and Brevo&apos;s volume band, not Klaviyo&apos;s bill.
            </p>
          </div>
          <button
            type="submit"
            className="btn btn--primary btn--big"
            data-jtbd-action="calculate"
            aria-disabled={inputsReady ? undefined : true}
          >
            {inputsReady ? "Price Klaviyo, Mailchimp and Brevo" : "Enter both numbers first"}
          </button>
          <p className="tool__example">
            <button
              type="button"
              className="quiet-link"
              data-jtbd-action="try-example"
              onClick={() => {
                setContacts(EXAMPLE.contacts);
                setSends(EXAMPLE.sends);
                calculate(EXAMPLE.contacts, EXAMPLE.sends);
              }}
            >
              Try an example: 12,500 contacts, 10,000 emails
            </button>
          </p>
        </form>

        {lines ? (
          <div
            className="receipt paper"
            role="region"
            aria-label="Klaviyo, Mailchimp and Brevo cost estimates"
            data-jtbd-output="receipt"
          >
            <div className="receipt__head">
              <p className="receipt__title">Your three-platform estimate</p>
              <p className="receipt__checked">
                Each figure was read from its vendor&apos;s own pricing page, linked in its row,
                with the check date stamped beside it.
              </p>
            </div>
            <div className="receipt__body" aria-live="polite">
              <QuoteLines lines={lines} />
              <p className="receipt__method">
                <span className="receipt__method-label">Basis: </span>
                {receiptMethod(lines)}
              </p>
              {notices.length ? (
                <ul className="receipt__notices" aria-label="Notes on these figures">
                  {notices.map((notice) => (
                    <li key={notice}>{notice}</li>
                  ))}
                </ul>
              ) : null}
            </div>
          </div>
        ) : (
          <div
            className="receipt receipt--blank"
            role="region"
            aria-label="Klaviyo, Mailchimp and Brevo cost estimates"
            data-jtbd-output="receipt"
          >
            {dataState === "validation_error" ? (
              <p className="receipt__error" role="alert">
                {error}
              </p>
            ) : (
              <div data-shipsite-sample="">
                <SampleReceipt />
                <p className="receipt__empty">
                  Sample estimate for {EXAMPLE.contacts} contacts and {EXAMPLE.sends} emails a
                  month, priced by the same captured tiers. Press “Try an example” to load it, or
                  enter your own numbers.
                </p>
              </div>
            )}
          </div>
        )}
      </div>
      <p className="muted receipt__usage">
        Estimated in your browser from each vendor&apos;s own published rates — your numbers never
        leave this page. For all five platforms at once, use the{" "}
        <Link href="/">email marketing cost calculator</Link>.
      </p>
    </section>
  );
}

// The pre-run receipt body: the example's real estimate, rendered from the
// same QuoteLines the live receipt uses, so the sample matches the tool's
// answer exactly.
function SampleReceipt() {
  return (
    <div className="receipt__body">
      <QuoteLines lines={SAMPLE_RECEIPT} />
      <p className="receipt__method">
        <span className="receipt__method-label">Basis: </span>
        {receiptMethod(SAMPLE_RECEIPT)}
      </p>
    </div>
  );
}
