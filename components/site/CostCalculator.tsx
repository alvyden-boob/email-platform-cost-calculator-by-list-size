"use client";

// The calculator: the site's product. Inputs on the left, the dated receipt
// on the right (the receipt is the signature object). Every printed figure
// passes through the cost-calculator capability's formula runner; the tier
// model behind each rate lives in lib/rates.ts and is computed only from
// dated captures.
//
// States (data-state on the tool root): empty → selected_or_uploaded (a
// valid contact count is typed) → processing → success, with validation_error
// for out-of-range input, runtime_error if the runner fails, and reset after
// Start over. The receipt stays blank until the visitor's own input prints
// one; the example sits below the inputs, one press away.

import { useEffect, useRef, useState } from "react";
import { capabilityContracts, capabilityRunners } from "../../lib/capabilities";
import { buildQuotes, CAPTURED_ON_LABEL } from "../../lib/rates";
import { formatMessage, formatPrice, type UiStrings } from "../../lib/ui-strings";
import { trackEvent } from "../../lib/analytics";

const CONTRACT = capabilityContracts.find((contract) => contract.id === "cost-calculator");
const EXPRESSION: string =
  CONTRACT && CONTRACT.params && typeof CONTRACT.params.expression === "string"
    ? CONTRACT.params.expression
    : "round(contacts * rate_per_contact, 2)";
const YEAR_EXPRESSION = "round(monthly * 12, 2)";

const CONTACTS_MAX = 2_000_000;
const SENDS_MAX = 500_000;
const FREE_CALC_LIMIT = 10;

type ReceiptLine = {
  vendor: string;
  plan: string;
  monthly: number;
  yearly: number;
  annualCaptured: boolean;
  stamps: string[];
  warning?: string;
  note: string;
};

type Receipt = {
  lines: ReceiptLine[];
  footnotes: string[];
  totalMonthly: number;
  totalYearly: number;
  method: string;
  notices: string[];
};

type ToolState = "empty" | "selected_or_uploaded" | "processing" | "success" | "validation_error" | "runtime_error" | "reset";

async function runFormula(expression: string, values: Record<string, number>): Promise<number> {
  const payload: Record<string, string> = {};
  for (const [name, value] of Object.entries(values)) payload[name] = String(value);
  const result = await capabilityRunners["cost-calculator"](
    payload,
    { params: { expression, precision: 2 } },
  );
  if (result.status !== "success" || !result.value || typeof result.value.value !== "string") {
    throw new Error(result.message ?? "The calculation failed.");
  }
  const parsed = Number(result.value.value);
  if (!Number.isFinite(parsed)) throw new Error("The result is not a number.");
  return parsed;
}

function parseCount(raw: string): number | null {
  const cleaned = raw.replace(/[,\s]/g, "");
  if (!cleaned) return null;
  if (!/^\d+$/.test(cleaned)) return null;
  return Number(cleaned);
}

export function CostCalculator({
  strings: t,
  language,
}: {
  strings: UiStrings;
  language: string;
}) {
  const [contacts, setContacts] = useState("2,500");
  const [sends, setSends] = useState("2,000");
  const [billing, setBilling] = useState<"monthly" | "yearly">("monthly");
  const [sms, setSms] = useState(false);
  const [dataState, setDataState] = useState<ToolState>("empty");
  const [error, setError] = useState("");
  const [receipt, setReceipt] = useState<Receipt | null>(null);
  const [usage, setUsage] = useState(0);
  const [showPaywall, setShowPaywall] = useState(false);
  const [working, setWorking] = useState(false);
  const contactsRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    try {
      const month = new Date().toISOString().slice(0, 7);
      const stored = window.localStorage.getItem("emcc-usage");
      if (stored) {
        const parsed = JSON.parse(stored) as { month?: string; used?: number };
        if (parsed.month === month && typeof parsed.used === "number") setUsage(parsed.used);
      }
    } catch {
      // the usage line is informational only
    }
  }, []);

  const contactsNumber = parseCount(contacts);
  const sendsNumber = sends.trim() ? parseCount(sends) : null;
  const contactsValid =
    contactsNumber !== null && contactsNumber >= 1 && contactsNumber <= CONTACTS_MAX;
  const sendsValid =
    sendsNumber === null || (sendsNumber >= 0 && sendsNumber <= SENDS_MAX);
  const ready = contactsValid && sendsValid && !working;

  function noteInputState(): void {
    if (dataState === "processing") return;
    if (contacts.trim() === "" && sends.trim() === "") setDataState(receipt ? "success" : "empty");
    else setDataState(contactsValid && sendsValid ? "selected_or_uploaded" : "empty");
  }

  async function calculate(): Promise<void> {
    setError("");
    setShowPaywall(false);
    if (!contactsValid) {
      setDataState("validation_error");
      setError(t.validationContacts);
      trackEvent("task_error", { tool: "cost-calculator", stage: "validation" });
      contactsRef.current?.focus();
      return;
    }
    if (!sendsValid) {
      setDataState("validation_error");
      setError(t.validationSends);
      trackEvent("task_error", { tool: "cost-calculator", stage: "validation" });
      return;
    }
    const contactCount = contactsNumber as number;
    const sendCount = sendsNumber;
    setWorking(true);
    setDataState("processing");
    trackEvent("task_start", { tool: "cost-calculator", contacts: contactCount });
    // The receipt prints top to bottom; the wait is one beat, not a fake job.
    await new Promise((resolve) => setTimeout(resolve, 280));
    try {
      const result = buildQuotes(contactCount, sendCount, { sms });
      const lines: ReceiptLine[] = [];
      let totalMonthly = 0;
      let totalYearly = 0;
      for (const quote of result.lines) {
        // Every printed figure is computed by the capability's own runner.
        const monthly = await runFormula(EXPRESSION, {
          contacts: contactCount,
          rate_per_contact: quote.monthly / contactCount,
        });
        const yearly = quote.annualCaptured
          ? quote.yearly
          : await runFormula(YEAR_EXPRESSION, { monthly });
        totalMonthly += monthly;
        totalYearly += yearly;
        const stamps: string[] = [formatMessage(t.captureStamp, { date: quote.capturedOn })];
        if (quote.monthly === 0) stamps.push(t.freeStamp);
        if (quote.beyondCapture) stamps.push(t.confirmStamp);
        else if (quote.approximate) stamps.push(t.estimateStamp);
        lines.push({
          vendor: quote.vendor,
          plan: quote.plan,
          monthly,
          yearly,
          annualCaptured: quote.annualCaptured,
          stamps,
          warning: quote.warning,
          note: quote.notes.join(" "),
        });
      }
      setReceipt({
        lines,
        footnotes: result.footnotes,
        totalMonthly,
        totalYearly,
        method: result.method,
        notices: result.notices,
      });
      setDataState("success");
      trackEvent("task_complete", { tool: "cost-calculator", contacts: contactCount });
      try {
        const month = new Date().toISOString().slice(0, 7);
        const next = usage + 1;
        setUsage(next);
        window.localStorage.setItem("emcc-usage", JSON.stringify({ month, used: next }));
      } catch {
        // storage may be unavailable; the receipt is unaffected
      }
    } catch {
      setReceipt(null);
      setDataState("runtime_error");
      setError(t.runtimeError);
      trackEvent("task_error", { tool: "cost-calculator", stage: "runtime" });
    } finally {
      setWorking(false);
    }
  }

  function reset(): void {
    setContacts("");
    setSends("");
    setReceipt(null);
    setError("");
    setShowPaywall(false);
    setDataState("reset");
    contactsRef.current?.focus();
  }

  async function runExample(): Promise<void> {
    setContacts("12,500");
    setSends("10,000");
    await calculate();
  }

  return (
    <section
      className="tool"
      id="calculator"
      aria-label={t.toolRegionLabel}
      data-capability="cost-calculator"
      data-operation="formula"
      data-state={dataState}
    >
      <div className="tool__grid">
        <form
          className="tool__inputs panel"
          aria-label={t.toolRegionLabel}
          onSubmit={(event) => {
            event.preventDefault();
            if (!working) void calculate();
          }}
        >
          <div className="field">
            <label className="field-label" htmlFor="contacts">
              {t.contactsLabel}
            </label>
            <input
              ref={contactsRef}
              id="contacts"
              className="input"
              type="text"
              inputMode="numeric"
              autoComplete="off"
              placeholder="e.g. 2,500"
              value={contacts}
              aria-invalid={dataState === "validation_error" && !contactsValid}
              onChange={(event) => {
                setContacts(event.target.value);
                noteInputState();
              }}
            />
            {t.contactsHint ? <p className="field-hint">{t.contactsHint}</p> : null}
          </div>
          <div className="field">
            <label className="field-label" htmlFor="sends">
              {t.sendsLabel}
            </label>
            <input
              id="sends"
              className="input"
              type="text"
              inputMode="numeric"
              autoComplete="off"
              placeholder="e.g. 2,000"
              value={sends}
              aria-invalid={dataState === "validation_error" && !sendsValid}
              onChange={(event) => {
                setSends(event.target.value);
                noteInputState();
              }}
            />
          </div>
          <fieldset className="field seg">
            <legend className="field-label">{t.billingLabel}</legend>
            <div className="seg__options">
              <label className="seg__option">
                <input
                  type="radio"
                  name="billing"
                  value="monthly"
                  checked={billing === "monthly"}
                  onChange={() => setBilling("monthly")}
                />
                <span>{t.billingMonthly}</span>
              </label>
              <label className="seg__option">
                <input
                  type="radio"
                  name="billing"
                  value="yearly"
                  checked={billing === "yearly"}
                  onChange={() => setBilling("yearly")}
                />
                <span>{t.billingYearly}</span>
              </label>
            </div>
          </fieldset>
          <div className="field field--check">
            <label className="check">
              <input
                type="checkbox"
                checked={sms}
                onChange={(event) => setSms(event.target.checked)}
              />
              <span>{t.smsAddOn}</span>
            </label>
            {t.smsAddOnHint ? <p className="field-hint">{t.smsAddOnHint}</p> : null}
          </div>
          <button type="submit" className="btn btn--primary btn--big" data-jtbd-action="calculate">
            {working ? t.calculating : t.calculate}
          </button>
          <p className="tool__example">
            <button type="button" className="quiet-link" onClick={() => void runExample()}>
              {formatMessage(t.tryExample, { example: t.exampleInputs })}
            </button>
          </p>
          {contacts.trim() !== "" || sends.trim() !== "" ? (
            <p className="tool__reset-row">
              <button type="button" className="quiet-link" onClick={reset}>
                {t.reset}
              </button>
            </p>
          ) : null}
        </form>

        {receipt ? (
          <div className="receipt paper" role="region" aria-label={t.resultRegionLabel} data-jtbd-output="receipt">
            <div className="receipt__head">
              <p className="receipt__title">{t.receiptTitle}</p>
              <p className="receipt__checked">{formatMessage(t.checkedLine, { date: CAPTURED_ON_LABEL })}</p>
            </div>
            <div className="receipt__body" aria-live="polite">
              <ol className="receipt__rows">
                {receipt.lines.map((line, index) => (
                  <li
                    className="receipt-row"
                    key={line.vendor}
                    style={{ animationDelay: `${index * 60}ms` }}
                  >
                    <div className="receipt-row__main">
                      <span className="receipt-row__vendor">{line.vendor}</span>
                      <span className="receipt-row__plan">{line.plan}</span>
                      {line.warning ? (
                        <span className="receipt-row__warn">{line.warning}</span>
                      ) : null}
                    </div>
                    <span className="receipt-row__leader" aria-hidden="true" />
                    <div className="receipt-row__figures">
                      <span
                        className={
                          billing === "monthly"
                            ? "receipt-row__amount"
                            : "receipt-row__amount receipt-row__amount--quiet"
                        }
                      >
                        {formatPrice(line.monthly, "USD", language)}
                        <small>/mo</small>
                      </span>
                      <span
                        className={
                          billing === "yearly"
                            ? "receipt-row__amount"
                            : "receipt-row__amount receipt-row__amount--quiet"
                        }
                      >
                        {formatPrice(line.yearly, "USD", language)}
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
                  </li>
                ))}
              </ol>
              <div className="receipt__total">
                <span>{billing === "monthly" ? t.totalMonthly : t.totalYearly}</span>
                <span className="receipt__total-figure">
                  {formatPrice(billing === "monthly" ? receipt.totalMonthly : receipt.totalYearly, "USD", language)}
                </span>
                <span className="receipt__total-alt">
                  {billing === "monthly"
                    ? formatMessage(t.totalYearly, {}) + ": " + formatPrice(receipt.totalYearly, "USD", language)
                    : formatMessage(t.totalMonthly, {}) + ": " + formatPrice(receipt.totalMonthly, "USD", language)}
                </span>
              </div>
              {receipt.notices.length ? (
                <ul className="receipt__notices" aria-label={t.noticesLabel}>
                  {receipt.notices.map((notice) => (
                    <li key={notice}>{notice}</li>
                  ))}
                </ul>
              ) : null}
              {receipt.method ? (
                <p className="receipt__method">
                  <span className="receipt__method-label">{t.methodLabel}: </span>
                  {receipt.method}
                </p>
              ) : null}
              {receipt.footnotes.length ? (
                <ul className="receipt__footnotes">
                  {receipt.footnotes.map((note) => (
                    <li key={note}>{note}</li>
                  ))}
                </ul>
              ) : null}
              <div className="receipt__actions">
                <button type="button" className="quiet-link" onClick={() => {
                  setShowPaywall(true);
                  trackEvent("export", { tool: "cost-calculator", where: "download", reason: "export", plan: "free" });
                }}>
                  {t.downloadCsv}
                </button>
              </div>
              {showPaywall ? (
                <aside className="paywall" aria-label={t.paywallTitle}>
                  <p className="paywall__title">{t.paywallTitle}</p>
                  <p className="paywall__body">{t.paywallBody}</p>
                  <a className="quiet-link" href="/pricing/">
                    {t.paywallCta}
                  </a>
                </aside>
              ) : null}
              <p className="receipt__usage">
                {usage > FREE_CALC_LIMIT
                  ? t.usageOver
                  : formatMessage(t.usageLine, { used: usage })}
              </p>
            </div>
          </div>
        ) : (
          <div className="receipt receipt--blank" role="region" aria-label={t.resultRegionLabel} data-jtbd-output="receipt">
            {dataState === "processing" ? (
              <p className="receipt__working" role="status">{t.calculating}</p>
            ) : dataState === "runtime_error" || dataState === "validation_error" ? (
              <p className="receipt__error" role="alert">{error}</p>
            ) : (
              <p className="receipt__empty">{t.receiptEmpty}</p>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
