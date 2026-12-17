"use client";

// The three-platform preset quote tool for /klaviyo-pricing/ — the frozen
// copy's calculator section promises it: Klaviyo, Mailchimp and Brevo priced
// together at the visitor's own numbers. Same dated arithmetic as the hub
// calculator (lib/rates.ts, buildQuotes) and the same tool classes and states
// as the Mailchimp preset — no new look, no new dependency. The typed numbers
// are held in their own state and are never reset by another action on the
// page (the input-reset trap from the hub calculator must not come back here).

import { useState } from "react";
import Link from "next/link";
import {
  CAPTURED_AT,
  CONTACTS_MAX,
  SENDS_MAX,
  buildQuotes,
  PRICING_URLS,
  type QuoteLine,
} from "../../lib/rates";
import { formatPrice } from "../../lib/ui-strings";

const PRESET_VENDORS = ["Klaviyo", "Mailchimp", "Brevo"];

const EXAMPLE = { contacts: "12,500", sends: "10,000" };

const CAPTURED_LABEL = new Date(`${CAPTURED_AT}T00:00:00Z`).toLocaleDateString("en-GB", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

function parseCount(raw: string): number | null {
  const value = Number(raw.replace(/,/g, "").trim());
  return Number.isFinite(value) && value >= 0 && Number.isInteger(value) ? value : null;
}

export default function KlaviyoQuote() {
  const [contacts, setContacts] = useState("2,500");
  const [sends, setSends] = useState("2,000");
  const [lines, setLines] = useState<QuoteLine[] | null>(null);
  const [notices, setNotices] = useState<string[]>([]);
  const [error, setError] = useState("");
  const [dataState, setDataState] = useState<"empty" | "result" | "validation_error">("empty");

  const contactsInvalid = dataState === "validation_error" && parseCount(contacts) === null;
  const sendsInvalid = dataState === "validation_error" && parseCount(sends) === null;

  function calculate(contactsRaw = contacts, sendsRaw = sends): void {
    const contactsValue = parseCount(contactsRaw);
    const sendsValue = parseCount(sendsRaw);
    if (contactsValue === null || sendsValue === null) {
      setError("Enter your contact count and your monthly email volume as whole numbers.");
      setDataState("validation_error");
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
    setLines(
      receipt.lines
        .filter((line) => PRESET_VENDORS.includes(line.vendor))
        .sort((a, b) => a.monthly - b.monthly),
    );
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
          <button type="submit" className="btn btn--primary btn--big" data-jtbd-action="calculate">
            Price Klaviyo, Mailchimp and Brevo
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
                Captured {CAPTURED_LABEL} from each vendor&apos;s own pricing page, linked in its
                row.
              </p>
            </div>
            <div className="receipt__body" aria-live="polite">
              <ol className="receipt__rows">
                {lines.map((line) => (
                  <li className="receipt-row" key={line.vendor}>
                    <div className="receipt-row__main">
                      <span className="receipt-row__vendor">
                        <a
                          href={PRICING_URLS[line.vendor]}
                          target="_blank"
                          rel="nofollow sponsored noopener"
                        >
                          {line.vendor}
                        </a>
                      </span>
                      <span className="receipt-row__plan">{line.plan} plan</span>
                      {line.warning ? (
                        <span className="receipt-row__warn">{line.warning}</span>
                      ) : null}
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
              <p className="receipt__method">
                <span className="receipt__method-label">Basis: </span>
                {lines.map((line) => `${line.vendor} — ${line.basis}`).join("; ")}. Ranked cheapest
                first; the yearly figure is twelve monthly bills where the vendor publishes no
                annual price.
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
              <p className="receipt__empty">
                Enter your contact count and monthly email volume to see what Klaviyo, Mailchimp and
                Brevo would each charge you, ranked cheapest first, with the capture date beside
                every figure.
              </p>
            )}
          </div>
        )}
      </div>
      <p className="muted receipt__usage">
        Estimated in your browser from the dataset captured{" "}
        <time dateTime={CAPTURED_AT}>{CAPTURED_LABEL}</time> — your numbers never leave this page.
        For all five platforms at once, use the{" "}
        <Link href="/">email marketing cost calculator</Link>.
      </p>
    </section>
  );
}
