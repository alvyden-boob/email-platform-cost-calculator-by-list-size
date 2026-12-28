"use client";

// The ActiveCampaign / Constant Contact preset quote tool, shared by their
// pricing pages. One input — the size of your list — priced against all
// three plans of the vendor's recorded ladder (lib/rates.ts, captured
// 21 December 2026). Same receipt classes, states and sample pattern as the
// Mailchimp and Klaviyo preset tools: empty -> sample -> result, or
// validation_error. The typed number lives in its own state and is never
// reset by another action on the page.

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ACTIVECAMPAIGN,
  ACTIVECAMPAIGN_LADDER,
  ACTIVECAMPAIGN_PLANS,
  CONSTANT_CONTACT,
  CONSTANT_CONTACT_LADDER,
  CONSTANT_CONTACT_PLANS,
  LADDER_CAPTURED_AT,
  ladderPlanPrice,
  rateCaptures,
  type LadderStep,
} from "../../lib/rates";
import { formatPrice } from "../../lib/ui-strings";

type VendorKey = "activecampaign" | "constantcontact";

type LadderRow = {
  plan: string;
  monthly: number | null;
  yearly: number | null;
  stepContacts: number;
  bumped: boolean;
  beyond: boolean;
};

const VENDOR_CONFIG: Record<
  VendorKey,
  { name: string; plans: readonly string[]; ladder: LadderStep[]; inputId: string }
> = {
  activecampaign: {
    name: ACTIVECAMPAIGN,
    plans: ACTIVECAMPAIGN_PLANS,
    ladder: ACTIVECAMPAIGN_LADDER,
    inputId: "ac-contacts",
  },
  constantcontact: {
    name: CONSTANT_CONTACT,
    plans: CONSTANT_CONTACT_PLANS,
    ladder: CONSTANT_CONTACT_LADDER,
    inputId: "cc-contacts",
  },
};

const CONTACTS_INPUT_MAX = 1_000_000;

const LADDER_CHECKED_LABEL = new Date(`${LADDER_CAPTURED_AT}T00:00:00Z`).toLocaleDateString(
  "en-GB",
  { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" },
);

function sourceUrlFor(name: string): string {
  return rateCaptures.find((capture) => capture.vendor === name)?.sourceUrl ?? "#";
}

function parseCount(raw: string): number | null {
  const value = Number(raw.replace(/,/g, "").trim());
  return Number.isFinite(value) && value >= 0 && Number.isInteger(value) ? value : null;
}

function quoteLadder(vendorKey: VendorKey, contacts: number): LadderRow[] {
  const config = VENDOR_CONFIG[vendorKey];
  return config.plans.map((plan, planIndex) => {
    const { monthly, step, beyond } = ladderPlanPrice(config.ladder, planIndex, contacts);
    return {
      plan,
      monthly,
      yearly: monthly === null ? null : monthly * 12,
      stepContacts: step.contacts,
      bumped: !beyond && step.contacts > contacts,
      beyond,
    };
  });
}

export default function LadderQuote({ vendor }: { vendor: VendorKey }) {
  const config = VENDOR_CONFIG[vendor];
  const [contacts, setContacts] = useState("");
  const [rows, setRows] = useState<LadderRow[] | null>(null);
  const [error, setError] = useState("");
  const [dataState, setDataState] = useState<"empty" | "result" | "validation_error">("empty");

  const sampleRows = useMemo(() => quoteLadder(vendor, 2_500), [vendor]);
  const contactsInvalid = dataState === "validation_error" && parseCount(contacts) === null;
  const inputsReady = parseCount(contacts) !== null;
  const sourceUrl = sourceUrlFor(config.name);

  function calculate(contactsRaw = contacts): void {
    const contactsValue = parseCount(contactsRaw);
    if (contactsValue === null) {
      setError("Enter your contact count as a whole number, e.g. 2,500.");
      setDataState("validation_error");
      document.getElementById(config.inputId)?.focus();
      return;
    }
    if (contactsValue > CONTACTS_INPUT_MAX) {
      setError(
        `This ladder covers lists up to ${CONTACTS_INPUT_MAX.toLocaleString("en-US")} contacts; past that every plan here is a custom quote.`,
      );
      setDataState("validation_error");
      return;
    }
    setError("");
    setRows(quoteLadder(vendor, contactsValue));
    setDataState("result");
  }

  return (
    <section
      className="tool"
      id={`${vendor}-calculator`}
      aria-label={`${config.name} pricing calculator`}
      data-state={dataState}
    >
      <div className="tool__grid">
        <form
          className="tool__inputs panel"
          aria-label={`${config.name} pricing calculator`}
          onSubmit={(event) => {
            event.preventDefault();
            calculate();
          }}
        >
          <div className="field">
            <label className="field-label" htmlFor={config.inputId}>
              Contacts on your list
            </label>
            <input
              id={config.inputId}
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
              {vendor === "activecampaign"
                ? "Bills every stored contact — unsubscribed included."
                : "Sized by the contacts your account stores."}
            </p>
          </div>
          <button
            type="submit"
            className="btn btn--primary btn--big"
            data-jtbd-action="calculate"
            aria-disabled={inputsReady ? undefined : true}
          >
            {inputsReady ? `Price all three ${config.name} plans` : "Enter your contact count first"}
          </button>
          <p className="tool__example">
            <button
              type="button"
              className="quiet-link"
              data-jtbd-action="try-example"
              onClick={() => {
                setContacts("2,500");
                calculate("2,500");
              }}
            >
              Try an example: 2,500 contacts
            </button>
          </p>
        </form>

        {rows ? (
          <div
            className="receipt paper"
            role="region"
            aria-label={`${config.name} cost estimate`}
            data-jtbd-output="receipt"
          >
            <div className="receipt__head">
              <p className="receipt__title">Your {config.name} estimate</p>
              <p className="receipt__checked">
                Captured {LADDER_CHECKED_LABEL} from{" "}
                <a href={sourceUrl} target="_blank" rel="noopener">
                  sidebysend.com
                </a>
              </p>
            </div>
            <div className="receipt__body" aria-live="polite">
              <ol className="receipt__rows">
                {rows.map((row) => (
                  <li className="receipt-row" key={row.plan}>
                    <div className="receipt-row__main">
                      <span className="receipt-row__vendor">{row.plan}</span>
                      <span className="receipt-row__plan">
                        {row.stepContacts.toLocaleString("en-US")}-contact step
                      </span>
                      {row.bumped ? (
                        <span className="receipt-row__warn">your list pays the next size up</span>
                      ) : null}
                    </div>
                    <span className="receipt-row__leader" aria-hidden="true" />
                    <div className="receipt-row__figures">
                      {row.monthly === null ? (
                        <span className="receipt-row__amount">Contact Sales</span>
                      ) : (
                        <>
                          <span className="receipt-row__amount">
                            {formatPrice(row.monthly, "USD", "en")}
                            <small>/mo</small>
                          </span>{" "}
                          <span className="receipt-row__amount">
                            {formatPrice(row.yearly ?? 0, "USD", "en")}
                            <small>/yr</small>
                          </span>
                        </>
                      )}
                      <span className="receipt-row__stamps">
                        {row.beyond ? <span className="stamp">last recorded price</span> : null}
                      </span>
                    </div>
                  </li>
                ))}
              </ol>
              <p className="receipt__method">
                <span className="receipt__method-label">Basis: </span>
                the recorded fee ladder — a list between two recorded sizes pays the next size up;
                the yearly figure is twelve monthly bills.
              </p>
              <ul className="receipt__notices" aria-label="Notes on these figures">
                {rows.some((row) => row.bumped) ? (
                  <li>
                    A list of {Number(contacts.replace(/,/g, "")).toLocaleString("en-US")} contacts
                    bills at the{" "}
                    {rows[0].stepContacts.toLocaleString("en-US")}-contact step — the next recorded
                    stop above your size.
                  </li>
                ) : null}
                {rows.some((row) => row.beyond) ? (
                  <li>
                    Past 50,000 contacts {config.name} publishes no public price; these are the last
                    recorded figures and larger lists are quoted by the vendor&apos;s sales team.
                  </li>
                ) : null}
                <li>
                  Paying annually is cheaper than twelve monthly bills — the annual section below
                  has the rates.
                </li>
              </ul>
            </div>
          </div>
        ) : (
          <div
            className="receipt receipt--blank"
            role="region"
            aria-label={`${config.name} cost estimate`}
            data-jtbd-output="receipt"
          >
            {dataState === "validation_error" ? (
              <p className="receipt__error" role="alert">
                {error}
              </p>
            ) : (
              <div data-shipsite-sample="">
                <SampleReceipt rows={sampleRows} />
                <p className="receipt__empty">
                  Sample estimate for a 2,500-contact list, priced by the same recorded ladder.
                  Press “Try an example” to load it, or enter your own count.
                </p>
              </div>
            )}
          </div>
        )}
      </div>
      <p className="muted receipt__usage">
        Estimated in your browser from the fee schedule recorded{" "}
        <time dateTime={LADDER_CAPTURED_AT}>{LADDER_CHECKED_LABEL}</time> — your numbers never leave
        this page. For all five platforms at once, use the{" "}
        <Link href="/">email marketing cost calculator</Link>.
      </p>
    </section>
  );
}

// The pre-run receipt body: the example's real estimate, rendered from the
// same ladder functions the live receipt uses, so the sample matches the
// tool's answer exactly.
function SampleReceipt({ rows }: { rows: LadderRow[] }) {
  return (
    <div className="receipt__body">
      <ol className="receipt__rows">
        {rows.map((row) => (
          <li className="receipt-row" key={row.plan}>
            <div className="receipt-row__main">
              <span className="receipt-row__vendor">{row.plan}</span>
              <span className="receipt-row__plan">
                {row.stepContacts.toLocaleString("en-US")}-contact step
              </span>
            </div>
            <span className="receipt-row__leader" aria-hidden="true" />
            <div className="receipt-row__figures">
              <span className="receipt-row__amount">
                {formatPrice(row.monthly ?? 0, "USD", "en")}
                <small>/mo</small>
              </span>{" "}
              <span className="receipt-row__amount">
                {formatPrice(row.yearly ?? 0, "USD", "en")}
                <small>/yr</small>
              </span>
            </div>
          </li>
        ))}
      </ol>
      <p className="receipt__method">
        <span className="receipt__method-label">Basis: </span>
        the recorded fee ladder at the 2,500-contact step; the yearly figure is twelve monthly
        bills.
      </p>
    </div>
  );
}
