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
import {
  ReceiptActions,
  ProjectionSection,
  SavedScenariosSection,
  type SavedComparison,
} from "./PaidOutputs.tsx";

const CONTRACT = capabilityContracts.find((contract) => contract.id === "cost-calculator");
const EXPRESSION: string =
  CONTRACT && CONTRACT.params && typeof CONTRACT.params.expression === "string"
    ? CONTRACT.params.expression
    : "round(contacts * rate_per_contact, 2)";
const YEAR_EXPRESSION = "round(monthly * 12, 2)";

const CONTACTS_MAX = 2_000_000;
const SENDS_MAX = 500_000;
const SAVED_MAX = 10;
const SAVED_KEY = "emcc-saved";

// Every outbound link is the vendor's own official pricing page — the same URL
// each rate's capture was taken from. No tracking ids: the site earns, if at
// all, a plain commission, and says so beside the receipt.
const VENDOR_LINKS: Record<string, string> = {
  Mailchimp: "https://mailchimp.com/pricing/",
  Brevo: "https://www.brevo.com/pricing/",
  Klaviyo: "https://www.klaviyo.com/pricing",
};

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

// The savings stamp, computed from whatever lines the receipt printed: a $0
// line wins ("your list fits…"), otherwise the yearly gap between the
// dearest and the cheapest paid line, when it is worth naming (≥ $5/mo).
type Savings =
  | { kind: "zero"; vendor: string; plan: string }
  | { kind: "switch"; from: string; to: string; yearly: number };

function savingsFrom(lines: ReceiptLine[]): Savings | null {
  if (!lines.length) return null;
  const zero = lines.find((line) => line.monthly === 0);
  if (zero) return { kind: "zero", vendor: zero.vendor, plan: zero.plan };
  const sorted = [...lines].sort((a, b) => a.monthly - b.monthly);
  const cheapest = sorted[0];
  const dearest = sorted[sorted.length - 1];
  const diff = dearest.monthly - cheapest.monthly;
  if (diff >= 5) {
    return { kind: "switch", from: dearest.vendor, to: cheapest.vendor, yearly: Math.round(diff * 12) };
  }
  return null;
}

function csvCell(value: string | number | null): string {
  const text = String(value ?? "");
  return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

function comparisonsCsv(rows: SavedComparison[]): string {
  const header = [
    "name",
    "vendor",
    "plan",
    "monthly_usd",
    "yearly_usd",
    "contacts",
    "monthly_emails",
    "billing",
  ];
  const lines = [header.join(",")];
  for (const row of rows) {
    const printed = row.receipt as { lines?: ReceiptLine[] } | null;
    for (const line of printed?.lines ?? []) {
      lines.push(
        [
          csvCell(row.name),
          csvCell(line.vendor),
          csvCell(line.plan),
          line.monthly.toFixed(2),
          line.yearly.toFixed(2),
          csvCell(row.contacts),
          csvCell(row.sends),
          row.billing,
        ].join(","),
      );
    }
  }
  return lines.join("\n");
}

function downloadCsvFile(text: string, filename: string): void {
  const blob = new Blob([text], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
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
  const [working, setWorking] = useState(false);
  const contactsRef = useRef<HTMLInputElement>(null);
  const sendsRef = useRef<HTMLInputElement>(null);
  const [saved, setSaved] = useState<SavedComparison[]>([]);
  const [busy, setBusy] = useState<string | null>(null);
  const [saveFormOpen, setSaveFormOpen] = useState(false);
  const [saveName, setSaveName] = useState("");
  const [paidMessage, setPaidMessage] = useState("");

  // The visitor's typed inputs survive anything that remounts or re-renders
  // the tool: they are persisted as they change and restored on mount, so no
  // toggle, navigation or hydration recovery can silently price a list the
  // visitor never chose.
  // Both number inputs are uncontrolled: what the visitor types lives in the
  // DOM, so the hydration commit — which resets a controlled input to its
  // server-rendered value — can never wipe it. State is synced from the DOM
  // right after mount (and on every keystroke) so the receipt and the
  // persisted copy always match what the fields show.
  useEffect(() => {
    const domContacts = contactsRef.current?.value ?? "";
    const domSends = sendsRef.current?.value ?? "";
    try {
      const stored = window.localStorage.getItem("emcc-inputs");
      const parsed = stored
        ? (JSON.parse(stored) as {
            contacts?: string;
            sends?: string;
            billing?: string;
            sms?: boolean;
          })
        : {};
      const nextContacts = domContacts.trim() !== "" ? domContacts : parsed.contacts ?? "";
      const nextSends = domSends.trim() !== "" ? domSends : parsed.sends ?? "";
      if (contactsRef.current && nextContacts !== domContacts) contactsRef.current.value = nextContacts;
      if (sendsRef.current && nextSends !== domSends) sendsRef.current.value = nextSends;
      if (nextContacts.trim() !== "" && nextContacts !== "2,500") setDataState("selected_or_uploaded");
      if (parsed.billing === "monthly" || parsed.billing === "yearly") setBilling(parsed.billing);
      if (typeof parsed.sms === "boolean") setSms(parsed.sms);
      setContacts(nextContacts || "2,500");
      setSends(nextSends || "2,000");
    } catch {
      setContacts(domContacts || "2,500");
      setSends(domSends || "2,000");
      // restore is best effort; defaults stand when storage is unavailable
    }
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        "emcc-inputs",
        JSON.stringify({ contacts, sends, billing, sms }),
      );
    } catch {
      // storage may be unavailable; the form is unaffected
    }
  }, [contacts, sends, billing, sms]);

  // Saved comparisons live on this device only (localStorage, "emcc-saved"):
  // newest first, at most 10. Nothing is sent anywhere; no account is asked
  // for. An unreadable list behaves like an empty one.
  useEffect(() => {
    try {
      const stored = window.localStorage.getItem(SAVED_KEY);
      const parsed = stored ? (JSON.parse(stored) as SavedComparison[]) : [];
      if (Array.isArray(parsed)) setSaved(parsed.slice(0, SAVED_MAX));
    } catch {
      // restore is best effort
    }
  }, []);

  function persistSaved(next: SavedComparison[]): void {
    const trimmed = next.slice(0, SAVED_MAX);
    setSaved(trimmed);
    try {
      window.localStorage.setItem(SAVED_KEY, JSON.stringify(trimmed));
    } catch {
      // storage may be unavailable; the list still shows for this visit
    }
  }

  function saveScenario(): void {
    if (!receipt || busy) return;
    const name = saveName.trim();
    if (!name) {
      setPaidMessage(t.scenarioNeedsName);
      return;
    }
    setBusy("save");
    setPaidMessage("");
    const row: SavedComparison = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      name,
      contacts: contactsNumber,
      sends: sendsNumber,
      billing,
      sms,
      savedAt: new Date().toISOString(),
      receipt,
    };
    persistSaved([row, ...saved]);
    setSaveName("");
    setSaveFormOpen(false);
    setPaidMessage(t.scenarioSaved);
    setBusy(null);
  }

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



  function exportComparisonsCsv(rows: SavedComparison[], filename: string): void {
    if (busy || rows.length === 0) return;
    setBusy("csv");
    setPaidMessage("");
    try {
      downloadCsvFile(comparisonsCsv(rows), filename);
      setPaidMessage(t.exportReadyCsv);
      trackEvent("export", { tool: "cost-calculator", where: "receipt", reason: "export", kind: "csv" });
    } catch {
      setPaidMessage(t.exportError);
    } finally {
      setBusy(null);
    }
  }

  function exportReceiptCsv(): void {
    if (!receipt) return;
    exportComparisonsCsv(
      [
        {
          id: "current",
          name: null,
          contacts: contactsNumber,
          sends: sendsNumber,
          billing,
          sms,
          savedAt: new Date().toISOString(),
          receipt,
        },
      ],
      "cost-comparisons.csv",
    );
  }

  function exportPdf(): void {
    if (!receipt || busy) return;
    setPaidMessage("");
    trackEvent("export", { tool: "cost-calculator", where: "receipt", reason: "export", kind: "pdf" });
    // The PDF is the browser's own: a print-styled receipt, Save as PDF in the
    // dialog. No server, no account, no quota.
    window.print();
    setPaidMessage(t.exportReadyPdf);
  }

  function deleteScenario(id: string): void {
    if (busy) return;
    setPaidMessage("");
    persistSaved(saved.filter((row) => row.id !== id));
    setPaidMessage(t.scenarioDeleted);
  }

  // The two number inputs are uncontrolled: the visitor's typed values live in
  // the DOM, so the hydration commit can never reset them to the defaults, and
  // every read and every programmatic set goes through these helpers.
  function currentInputs(): { contacts: string; sends: string } {
    return {
      contacts: contactsRef.current?.value ?? contacts,
      sends: sendsRef.current?.value ?? sends,
    };
  }

  function setInputs(nextContacts: string, nextSends: string): void {
    if (contactsRef.current) contactsRef.current.value = nextContacts;
    if (sendsRef.current) sendsRef.current.value = nextSends;
    setContacts(nextContacts);
    setSends(nextSends);
  }

  function loadScenario(row: SavedComparison): void {
    if (busy) return;
    setBusy("load");
    setPaidMessage("");
    if (row.contacts !== null) setInputs(row.contacts.toLocaleString("en-US"), currentInputs().sends);
    if (row.sends !== null) setInputs(currentInputs().contacts, row.sends.toLocaleString("en-US"));
    if (row.billing === "monthly" || row.billing === "yearly") setBilling(row.billing);
    setSms(Boolean(row.sms));
    // A saved comparison reprints exactly what was saved: same figures, same
    // stamps — nothing is recomputed behind the visitor's back.
    const restored = row.receipt as Receipt | null;
    if (restored && Array.isArray(restored.lines) && restored.lines.length) {
      setReceipt(restored);
      setDataState("success");
      setError("");
    }
    setBusy(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function calculate(override?: { contacts?: string; sends?: string }): Promise<void> {
    const fromForm = currentInputs();
    const rawContacts = override?.contacts ?? fromForm.contacts;
    const rawSends = override?.sends ?? fromForm.sends;
    const contactCount = parseCount(rawContacts);
    const sendCount = rawSends.trim() ? parseCount(rawSends) : null;
    const contactsOk = contactCount !== null && contactCount >= 1 && contactCount <= CONTACTS_MAX;
    const sendsOk = sendCount === null || (sendCount >= 0 && sendCount <= SENDS_MAX);
    setError("");
    if (!contactsOk) {
      setDataState("validation_error");
      setError(t.validationContacts);
      trackEvent("task_error", { tool: "cost-calculator", stage: "validation" });
      contactsRef.current?.focus();
      return;
    }
    if (!sendsOk) {
      setDataState("validation_error");
      setError(t.validationSends);
      trackEvent("task_error", { tool: "cost-calculator", stage: "validation" });
      return;
    }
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
    setInputs("2,500", "2,000");
    setReceipt(null);
    setError("");
    setPaidMessage("");
    setDataState("reset");
    contactsRef.current?.focus();
  }

  async function runExample(): Promise<void> {
    // Pass the example values straight through: the receipt must be computed
    // from what the form is about to show, not from the state it replaces.
    const match = /([\d,]+)\s*contacts,\s*([\d,]+)\s*emails/.exec(t.exampleInputs);
    const example = match
      ? { contacts: match[1], sends: match[2] }
      : { contacts: "12,500", sends: "10,000" };
    setInputs(example.contacts, example.sends);
    await calculate(example);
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
              name="contacts"
              className="input"
              type="text"
              inputMode="numeric"
              autoComplete="off"
              placeholder="e.g. 2,500"
              defaultValue="2,500"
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
              ref={sendsRef}
              id="sends"
              name="sends"
              className="input"
              type="text"
              inputMode="numeric"
              autoComplete="off"
              placeholder="e.g. 2,000"
              defaultValue="2,000"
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
          <button type="submit" id="calculate-run" className="btn btn--primary btn--big" data-jtbd-action="calculate">
            {working ? t.calculating : t.calculate}
          </button>
          <p className="tool__example">
            <button type="button" id="example-run" data-jtbd-action="try-example" className="quiet-link" onClick={() => void runExample()}>
              {formatMessage(t.tryExample, { example: t.exampleInputs })}
            </button>
          </p>
          {receipt !== null && (contacts.trim() !== "" || sends.trim() !== "") ? (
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
                      </span>{" "}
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
                      {VENDOR_LINKS[line.vendor] ? (
                        <a
                          className="quiet-link receipt-row__cta"
                          href={VENDOR_LINKS[line.vendor]}
                          rel="nofollow sponsored noopener"
                          target="_blank"
                        >
                          {formatMessage(t.startWithVendor, { vendor: line.vendor })}
                        </a>
                      ) : null}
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
              {(() => {
                const savings = savingsFrom(receipt.lines);
                if (!savings) return null;
                return (
                  <p className="receipt__savings" role="status">
                    <span className="stamp stamp--savings">{t.savingsLabel}</span>{" "}
                    {savings.kind === "zero"
                      ? formatMessage(t.savingsZero, { vendor: savings.vendor, plan: savings.plan })
                      : formatMessage(t.savingsSwitch, { a: savings.from, b: savings.to, amount: savings.yearly })}
                  </p>
                );
              })()}
              <ReceiptActions
                t={t}
                busy={busy}
                saveFormOpen={saveFormOpen}
                saveName={saveName}
                message={paidMessage}
                onToggleSaveForm={() => {
                  setSaveFormOpen(!saveFormOpen);
                  setPaidMessage("");
                }}
                onSaveName={setSaveName}
                onSave={saveScenario}
                onExportCsv={exportReceiptCsv}
                onExportPdf={exportPdf}
              />
              <p className="receipt__disclosure">{t.affiliateDisclosure}</p>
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
      <div className="tool__paid">
        <ProjectionSection t={t} receipt={receipt} />
        <SavedScenariosSection
          t={t}
          saved={saved}
          busy={busy}
          onLoad={loadScenario}
          onDelete={deleteScenario}
          onExportRow={(row) => exportComparisonsCsv([row], "cost-comparison.csv")}
          onExportAll={() => exportComparisonsCsv(saved, "cost-comparisons.csv")}
        />
      </div>
    </section>
  );
}
