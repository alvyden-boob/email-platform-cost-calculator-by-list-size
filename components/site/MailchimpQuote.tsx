"use client";

// The Mailchimp-only preset quote tool for /platforms/mailchimp-pricing-calculator/.
// Same dated arithmetic as the hub calculator (lib/rates.ts, mailchimpQuote),
// preset to Mailchimp: two inputs, one button, and a receipt whose capture
// date and vendor source sit beside every figure. States: empty -> result,
// or validation_error — never a frozen empty state (P28). The typed numbers
// are held in their own state and are never reset by another action on the
// page (the input-reset trap from the hub calculator must not come back here).

import { useState } from "react";
import {
  CAPTURED_AT,
  CONTACTS_MAX,
  SENDS_MAX,
  mailchimpQuote,
  rateCaptures,
  type QuoteLine,
} from "../../lib/rates";
import { formatPrice } from "../../lib/ui-strings";

const MAILCHIMP_SOURCE_URL =
  rateCaptures.find((capture) => capture.vendor === "Mailchimp")?.sourceUrl ??
  "https://mailchimp.com/pricing/";

const EXAMPLE = { contacts: "12,500", sends: "10,000" };

// The sample outcome sits in the receipt before any run: the real estimate for
// the example's numbers, produced by the same mailchimpQuote the button runs,
// so what the visitor sees is exactly what "Try an example" reproduces.
const SAMPLE_QUOTE = mailchimpQuote(12500, 10000, false);

function parseCount(raw: string): number | null {
  const value = Number(raw.replace(/,/g, "").trim());
  return Number.isFinite(value) && value >= 0 && Number.isInteger(value) ? value : null;
}

export default function MailchimpQuote() {
  const [contacts, setContacts] = useState("2,500");
  const [sends, setSends] = useState("2,000");
  const [quote, setQuote] = useState<QuoteLine | null>(null);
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
        ? document.getElementById("mc-contacts")
        : document.getElementById("mc-sends")
      )?.focus();
      return;
    }
    if (contactsValue > CONTACTS_MAX || sendsValue > SENDS_MAX) {
      setError(
        `This tool covers Mailchimp's self-serve band: up to ${CONTACTS_MAX.toLocaleString("en-US")} contacts and ${SENDS_MAX.toLocaleString("en-US")} emails a month.`,
      );
      setDataState("validation_error");
      return;
    }
    setError("");
    setQuote(mailchimpQuote(contactsValue, sendsValue, false));
    setDataState("result");
  }

  return (
    <section
      className="tool"
      id="mailchimp-calculator"
      aria-label="Mailchimp pricing calculator"
      data-state={dataState}
    >
      <div className="tool__grid">
        <form
          className="tool__inputs panel"
          aria-label="Mailchimp pricing calculator"
          onSubmit={(event) => {
            event.preventDefault();
            calculate();
          }}
        >
          <div className="field">
            <label className="field-label" htmlFor="mc-contacts">
              Contacts on your list
            </label>
            <input
              id="mc-contacts"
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
            <p className="field-hint">Mailchimp bills every contact your audience stores.</p>
          </div>
          <div className="field">
            <label className="field-label" htmlFor="mc-sends">
              Emails you send each month
            </label>
            <input
              id="mc-sends"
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
            <p className="field-hint">Sends set the tier cap, not the bill.</p>
          </div>
          <button
            type="submit"
            className="btn btn--primary btn--big"
            data-jtbd-action="calculate"
            aria-disabled={inputsReady ? undefined : true}
          >
            {inputsReady ? "Calculate my Mailchimp cost" : "Enter both numbers first"}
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

        {quote ? (
          <div
            className="receipt paper"
            role="region"
            aria-label="Mailchimp cost estimate"
            data-jtbd-output="receipt"
          >
            <div className="receipt__head">
              <p className="receipt__title">Your Mailchimp estimate</p>
              <p className="receipt__checked">
                Captured {quote.capturedOn} from{" "}
                <a href={MAILCHIMP_SOURCE_URL} target="_blank" rel="noopener noreferrer">
                  Mailchimp&apos;s own pricing page
                </a>
              </p>
            </div>
            <div className="receipt__body" aria-live="polite">
              <ol className="receipt__rows">
                <li className="receipt-row">
                  <div className="receipt-row__main">
                    <span className="receipt-row__vendor">{quote.vendor}</span>
                    <span className="receipt-row__plan">{quote.plan} plan</span>
                    {quote.warning ? (
                      <span className="receipt-row__warn">{quote.warning}</span>
                    ) : null}
                  </div>
                  <span className="receipt-row__leader" aria-hidden="true" />
                  <div className="receipt-row__figures">
                    <span className="receipt-row__amount">
                      {formatPrice(quote.monthly, "USD", "en")}
                      <small>/mo</small>
                    </span>{" "}
                    <span className="receipt-row__amount">
                      {formatPrice(quote.yearly, "USD", "en")}
                      <small>/yr</small>
                    </span>
                    <span className="receipt-row__stamps">
                      {quote.stamps.map((stamp) => (
                        <span className="stamp" key={stamp}>
                          {stamp}
                        </span>
                      ))}
                    </span>
                  </div>
                </li>
              </ol>
              <p className="receipt__method">
                <span className="receipt__method-label">Basis: </span>
                {quote.basis} — the yearly figure is twelve monthly bills; Mailchimp publishes no
                annual price.
              </p>
              {quote.notes.length ? (
                <ul className="receipt__notices" aria-label="Notes on this figure">
                  {quote.notes.map((note) => (
                    <li key={note}>{note}</li>
                  ))}
                </ul>
              ) : null}
            </div>
          </div>
        ) : (
          <div
            className="receipt receipt--blank"
            role="region"
            aria-label="Mailchimp cost estimate"
            data-jtbd-output="receipt"
          >
            {dataState === "validation_error" ? (
              <p className="receipt__error" role="alert">
                {error}
              </p>
            ) : (
              <div data-shipsite-sample="">
                <SampleReceipt quote={SAMPLE_QUOTE} />
                <p className="receipt__empty">
                  Sample estimate for 12,500 contacts and 10,000 emails a month. Press “Try an
                  example” to load it, or enter your own numbers.
                </p>
              </div>
            )}
          </div>
        )}
      </div>
      <p className="muted receipt__usage">
        Estimated in your browser from the dataset captured <time dateTime={CAPTURED_AT}>3 December 2026</time>{" "}
        — your numbers never leave this page.
      </p>
    </section>
  );
}

// The pre-run receipt body: the example's real estimate, rendered by the same
// function the live receipt uses, so the sample matches the tool's answer.
function SampleReceipt({ quote }: { quote: QuoteLine }) {
  return (
    <div className="receipt__body">
      <ol className="receipt__rows">
        <li className="receipt-row">
          <div className="receipt-row__main">
            <span className="receipt-row__vendor">{quote.vendor}</span>
            <span className="receipt-row__plan">{quote.plan} plan</span>
            {quote.warning ? (
              <span className="receipt-row__warn">{quote.warning}</span>
            ) : null}
          </div>
          <span className="receipt-row__leader" aria-hidden="true" />
          <div className="receipt-row__figures">
            <span className="receipt-row__amount">
              {formatPrice(quote.monthly, "USD", "en")}
              <small>/mo</small>
            </span>{" "}
            <span className="receipt-row__amount">
              {formatPrice(quote.yearly, "USD", "en")}
              <small>/yr</small>
            </span>
            <span className="receipt-row__stamps">
              {quote.stamps.map((stamp) => (
                <span className="stamp" key={stamp}>
                  {stamp}
                </span>
              ))}
            </span>
          </div>
        </li>
      </ol>
      <p className="receipt__method">
        <span className="receipt__method-label">Basis: </span>
        {quote.basis} — the yearly figure is twelve monthly bills; Mailchimp publishes no annual
        price.
      </p>
    </div>
  );
}
