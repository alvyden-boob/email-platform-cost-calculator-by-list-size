"use client";

// The platform cost calculator — the site's whole product, free and
// unlimited (owner decision 2026-12-09: the site is all-free; no sign-in,
// no checkout, no quotas anywhere). Everything runs in the visitor's
// browser: the ranked receipt is built from the dated captured tiers in
// lib/rates.ts, each row's cost-per-contact passes through the
// cost-per-contact capability's formula runner, and the 12-month
// projection lays the same captured rates out month by month. Inputs and
// saved comparisons persist in this browser at every change.

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { buildQuotes, MAILCHIMP, type QuoteLine, type Receipt } from "@/lib/rates";
import { buildProjection, type ProjectionLine } from "@/lib/projection";
import { capabilityRunners } from "@/lib/capabilities";
import type { UiStrings } from "@/lib/ui-strings";

const INPUTS_KEY = "emcc-inputs";
const SAVES_KEY = "emcc-saves";
const CONTACTS_LIMIT = 1_000_000;
const SENDS_LIMIT = 5_000_000;
const PROCESSING_MS = 280;

type VendorCapture = { sourceUrl: string; blurb: string };

const rateCaptures: Record<string, VendorCapture> = {
  Mailchimp: {
    sourceUrl: "https://mailchimp.com/pricing/",
    blurb: "Captured from Mailchimp's own pricing page 2 December 2026; the free limit was re-checked against the live page on 3 December 2026.",
  },
  Brevo: {
    sourceUrl: "https://www.brevo.com/pricing/",
    blurb: "Brevo's own machine-readable pricing catalog, fetched 3 December 2026.",
  },
  Klaviyo: {
    sourceUrl: "https://www.klaviyo.com/pricing",
    blurb: "Checked against Klaviyo's live pricing page on 3 December 2026.",
  },
};

type SavedComparison = {
  id: string;
  name: string;
  at: string;
  contacts: number;
  sends: number;
  sms: boolean;
  rows: { vendor: string; plan: string; monthly: number; yearly: number }[];
};

type Phase = "empty" | "selected_or_uploaded" | "processing" | "success" | "validation_error" | "runtime_error" | "reset";

export type CostCalculatorProps = {
  strings: UiStrings;
  brandName?: string;
  focus?: string | null;
};

const fmtInt = (value: number): string => value.toLocaleString("en-US");
const fmtPrice = (value: number): string => `$${value.toFixed(2)}`;

function parseCount(text: string): number | null {
  const cleaned = text.replace(/[,\s]/g, "");
  if (!/^\d+$/.test(cleaned)) return null;
  return Number(cleaned);
}

function csvCell(value: string): string {
  return /[",\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value;
}

function parseCsvLine(line: string): string[] {
  const cells: string[] = [];
  let current = "";
  let quoted = false;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (quoted) {
      if (ch === '"' && line[i + 1] === '"') { current += '"'; i += 1; }
      else if (ch === '"') quoted = false;
      else current += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ",") { cells.push(current); current = ""; }
    else current += ch;
  }
  cells.push(current);
  return cells;
}

const SAVES_CSV_HEADER = "save_id,name,saved_at,contacts,sends,platform,plan,monthly_usd,yearly_usd";

export default function CostCalculator({ strings: t, brandName = "Email Marketing Cost Calculator", focus = null }: CostCalculatorProps) {
  const [phase, setPhase] = useState<Phase>("empty");
  const [receipt, setReceipt] = useState<Receipt | null>(null);
  const [contactsValue, setContactsValue] = useState<number | null>(null);
  const [sendsValue, setSendsValue] = useState<number | null>(null);
  const [errors, setErrors] = useState<{ contacts?: string; sends?: string }>({});
  const [runtimeError, setRuntimeError] = useState<string | null>(null);
  const [sms, setSms] = useState(false);
  const [focusVendor, setFocusVendor] = useState<string | null>(focus);
  const [rates, setRates] = useState<Record<string, string>>({});
  const [saves, setSaves] = useState<SavedComparison[]>([]);
  const [saveName, setSaveName] = useState("");
  const [showSaveForm, setShowSaveForm] = useState(false);
  const [saveStatus, setSaveStatus] = useState<string | null>(null);

  const contactsRef = useRef<HTMLInputElement | null>(null);
  const sendsRef = useRef<HTMLInputElement | null>(null);
  const importRef = useRef<HTMLInputElement | null>(null);
  const timerRef = useRef<number | null>(null);
  const savesRef = useRef<string>("");

  const clearTimer = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  useEffect(() => () => clearTimer(), [clearTimer]);

  const readField = (raw: string, limit: number, message: string): { value: number | null; error?: string } => {
    if (!raw.trim()) return { value: null };
    const parsed = parseCount(raw);
    if (parsed === null || parsed < 1 || parsed > limit) return { value: null, error: message };
    return { value: parsed };
  };

  const liveCompute = useCallback((contacts: number, sends: number, withSms: boolean) => {
    try {
      const result = buildQuotes(contacts, sends, { sms: withSms });
      const cheapest = [...result.lines].sort((a, b) => a.monthly - b.monthly)[0];
      setReceipt(result);
      setRuntimeError(null);
      setPhase("success");
    } catch {
      setReceipt(null);
      setRuntimeError(t.runtimeError);
      setPhase("runtime_error");
    }
  }, [t.runtimeError]);

  const delayedCompute = useCallback((contacts: number, sends: number, withSms: boolean) => {
    clearTimer();
    setPhase("processing");
    timerRef.current = window.setTimeout(() => liveCompute(contacts, sends, withSms), PROCESSING_MS);
  }, [clearTimer, liveCompute]);

  const persistInputs = useCallback(() => {
    try {
      window.localStorage.setItem(INPUTS_KEY, JSON.stringify({
        contacts: contactsRef.current?.value ?? "",
        sends: sendsRef.current?.value ?? "",
        sms,
      }));
    } catch {
      /* storage unavailable: the tool still works, nothing persists */
    }
  }, [sms]);

  const handleInput = useCallback(() => {
    clearTimer();
    const rawContacts = contactsRef.current?.value ?? "";
    const rawSends = sendsRef.current?.value ?? "";
    const contacts = readField(rawContacts, CONTACTS_LIMIT, t.validationContacts);
    const sends = readField(rawSends, SENDS_LIMIT, t.validationSends);
    setContactsValue(contacts.value);
    setSendsValue(sends.value);
    setErrors({ contacts: contacts.error, sends: sends.error });
    setRuntimeError(null);
    persistInputs();
    if (contacts.error || sends.error) {
      setPhase("validation_error");
      return;
    }
    if (contacts.value === null || sends.value === null) {
      setPhase("selected_or_uploaded");
      return;
    }
    liveCompute(contacts.value, sends.value, sms);
  }, [clearTimer, liveCompute, persistInputs, sms, t.validationContacts, t.validationSends]);

  const onPriceButton = useCallback(() => {
    const rawContacts = contactsRef.current?.value ?? "";
    const rawSends = sendsRef.current?.value ?? "";
    const contacts = readField(rawContacts, CONTACTS_LIMIT, t.validationContacts);
    const sends = readField(rawSends, SENDS_LIMIT, t.validationSends);
    if (contacts.error || sends.error || contacts.value === null || sends.value === null) {
      setErrors({ contacts: contacts.error, sends: sends.error });
      setPhase(contacts.error || sends.error ? "validation_error" : "empty");
      if (!rawContacts.trim()) contactsRef.current?.focus();
      else if (!rawSends.trim()) sendsRef.current?.focus();
      else contactsRef.current?.focus();
      return;
    }
    setContactsValue(contacts.value);
    setSendsValue(sends.value);
    setErrors({});
    delayedCompute(contacts.value, sends.value, sms);
  }, [delayedCompute, sms, t.validationContacts, t.validationSends]);

  const runExample = useCallback(() => {
    const contacts = 12_500;
    const sends = 10_000;
    if (contactsRef.current) contactsRef.current.value = "12,500";
    if (sendsRef.current) sendsRef.current.value = "10,000";
    setContactsValue(contacts);
    setSendsValue(sends);
    setErrors({});
    persistInputs();
    delayedCompute(contacts, sends, sms);
  }, [delayedCompute, persistInputs, sms]);

  const startOver = useCallback(() => {
    clearTimer();
    if (contactsRef.current) contactsRef.current.value = "";
    if (sendsRef.current) sendsRef.current.value = "";
    setContactsValue(null);
    setSendsValue(null);
    setErrors({});
    setReceipt(null);
    setRates({});
    setRuntimeError(null);
    setPhase("reset");
    persistInputs();
    contactsRef.current?.focus();
  }, [clearTimer, persistInputs]);

  const toggleSms = useCallback((next: boolean) => {
    setSms(next);
    const rawContacts = contactsRef.current?.value ?? "";
    const rawSends = sendsRef.current?.value ?? "";
    const contacts = readField(rawContacts, CONTACTS_LIMIT, t.validationContacts);
    const sends = readField(rawSends, SENDS_LIMIT, t.validationSends);
    if (contacts.value !== null && sends.value !== null && !contacts.error && !sends.error) {
      liveCompute(contacts.value, sends.value, next);
    }
    try {
      window.localStorage.setItem(INPUTS_KEY, JSON.stringify({
        contacts: rawContacts, sends: rawSends, sms: next,
      }));
    } catch {
      /* storage unavailable */
    }
  }, [liveCompute, t.validationContacts, t.validationSends]);

  // Restore this visitor's own inputs and saved comparisons, and honour a
  // ?focus=mailchimp landing.
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(INPUTS_KEY);
      if (raw) {
        const saved = JSON.parse(raw) as { contacts?: string; sends?: string; sms?: boolean };
        if (saved.sms) setSms(true);
        if (saved.contacts && contactsRef.current) contactsRef.current.value = saved.contacts;
        if (saved.sends && sendsRef.current) sendsRef.current.value = saved.sends;
        const contacts = parseCount(saved.contacts ?? "");
        const sends = parseCount(saved.sends ?? "");
        if (contacts !== null && contacts >= 1 && contacts <= CONTACTS_LIMIT && sends !== null && sends >= 1 && sends <= SENDS_LIMIT) {
          setContactsValue(contacts);
          setSendsValue(sends);
          liveCompute(contacts, sends, Boolean(saved.sms));
        } else {
          setPhase("selected_or_uploaded");
        }
      }
      const savesRaw = window.localStorage.getItem(SAVES_KEY);
      if (savesRaw) setSaves(JSON.parse(savesRaw) as SavedComparison[]);
      const focusParam = new URLSearchParams(window.location.search).get("focus");
      if (focusParam === "mailchimp") setFocusVendor(MAILCHIMP);
    } catch {
      /* corrupted storage: start clean */
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Cost per contact through the capability's formula runner.
  useEffect(() => {
    let cancelled = false;
    if (!receipt || contactsValue === null || contactsValue <= 0) {
      setRates({});
      return;
    }
    const runner = capabilityRunners["cost-per-contact"];
    (async () => {
      const next: Record<string, string> = {};
      for (const line of receipt.lines) {
        let rate = line.monthly / contactsValue;
        try {
          const result = await runner(
            { monthly_cost: String(line.monthly), contacts: String(contactsValue) },
            { params: { expression: "monthly_cost / contacts", precision: 4, unit: "USD" } },
          );
          if (result.status === "success") {
            const value = result.value;
            const formatted = typeof value === "object" && value !== null && "value" in value
              ? String((value as { value: unknown }).value)
              : typeof value === "string" ? value : "";
            const parsed = Number.parseFloat(formatted);
            if (Number.isFinite(parsed)) rate = parsed;
          }
        } catch {
          /* the honest arithmetic above stands */
        }
        next[line.vendor] = rate === 0 ? "$0" : `$${rate.toFixed(4)}`;
      }
      if (!cancelled) setRates(next);
    })();
    return () => { cancelled = true; };
  }, [receipt, contactsValue]);

  const sortedLines = useMemo<QuoteLine[]>(
    () => (receipt ? [...receipt.lines].sort((a, b) => a.monthly - b.monthly) : []),
    [receipt],
  );

  const projectionRows = useMemo(() => {
    if (!receipt) return [];
    const lines: ProjectionLine[] = sortedLines.map((line) => ({
      vendor: line.vendor,
      monthly: line.monthly,
      yearly: line.yearly,
      annualCaptured: line.annualCaptured,
    }));
    return buildProjection(lines);
  }, [receipt, sortedLines]);

  const spread = sortedLines.length > 1
    ? sortedLines[sortedLines.length - 1].monthly - sortedLines[0].monthly
    : 0;
  const ready = contactsValue !== null && sendsValue !== null && !errors.contacts && !errors.sends;
  const kitState = phase === "processing" ? "working" : phase === "success" ? "success" : phase === "validation_error" || phase === "runtime_error" ? "error" : "idle";

  /* ---------- saved comparisons ---------- */

  const persistSaves = useCallback((next: SavedComparison[]) => {
    setSaves(next);
    try {
      window.localStorage.setItem(SAVES_KEY, JSON.stringify(next));
    } catch {
      /* storage unavailable */
    }
  }, []);

  const saveCurrent = useCallback(() => {
    if (!receipt || contactsValue === null || sendsValue === null) return;
    const name = saveName.trim() || `${fmtInt(contactsValue)} contacts · ${fmtInt(sendsValue)} emails`;
    const entry: SavedComparison = {
      id: `s-${Date.now()}`,
      name,
      at: new Date().toISOString().slice(0, 10),
      contacts: contactsValue,
      sends: sendsValue,
      sms,
      rows: sortedLines.map((line) => ({ vendor: line.vendor, plan: line.plan, monthly: line.monthly, yearly: line.yearly })),
    };
    persistSaves([entry, ...saves]);
    setSaveName("");
    setShowSaveForm(false);
    setSaveStatus(t.saved);
  }, [contactsValue, receipt, saveName, saves, sms, sortedLines, sendsValue, persistSaves, t.saved]);

  const loadSaved = useCallback((entry: SavedComparison) => {
    clearTimer();
    if (contactsRef.current) contactsRef.current.value = fmtInt(entry.contacts);
    if (sendsRef.current) sendsRef.current.value = fmtInt(entry.sends);
    setSms(entry.sms);
    setContactsValue(entry.contacts);
    setSendsValue(entry.sends);
    setErrors({});
    delayedCompute(entry.contacts, entry.sends, entry.sms);
  }, [clearTimer, delayedCompute]);

  const deleteSaved = useCallback((id: string) => {
    persistSaves(saves.filter((entry) => entry.id !== id));
    setSaveStatus(t.deleted);
  }, [persistSaves, saves, t.deleted]);

  const downloadReceiptCsv = useCallback(() => {
    if (!receipt || contactsValue === null) return;
    const rows = sortedLines.map((line) => [
      line.vendor,
      line.plan,
      line.monthly.toFixed(2),
      line.yearly.toFixed(2),
      (rates[line.vendor] ?? "").replace("$", ""),
      line.capturedOn,
      rateCaptures[line.vendor]?.sourceUrl ?? "",
    ].map(csvCell).join(","));
    const blob = new Blob([`${SAVES_CSV_HEADER.split(",").slice(2).join(",")}\n${rows.join("\n")}`], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `email-costs-${contactsValue}-contacts.csv`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
  }, [contactsValue, rates, receipt, sortedLines]);

  const exportSavesCsv = useCallback(() => {
    const rows: string[] = [];
    for (const entry of saves) {
      if (!entry.rows.length) {
        rows.push([entry.id, entry.name, entry.at, String(entry.contacts), String(entry.sends), "", "", "", ""].map(csvCell).join(","));
      }
      for (const row of entry.rows) {
        rows.push([
          entry.id, entry.name, entry.at, String(entry.contacts), String(entry.sends),
          row.vendor, row.plan, row.monthly.toFixed(2), row.yearly.toFixed(2),
        ].map(csvCell).join(","));
      }
    }
    const blob = new Blob([`${SAVES_CSV_HEADER}\n${rows.join("\n")}`], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "email-cost-savings.csv";
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
  }, [saves]);

  const importSavesCsv = useCallback(async (file: File) => {
    const text = await file.text();
    const lines = text.split(/\r?\n/).filter(Boolean);
    if (!lines.length || lines[0] !== SAVES_CSV_HEADER) {
      setSaveStatus(t.importFailed);
      return;
    }
    const map = new Map<string, SavedComparison>();
    for (const line of lines.slice(1)) {
      const cells = parseCsvLine(line);
      if (cells.length < 9) continue;
      const [id, name, at, contacts, sends, vendor, plan, monthly, yearly] = cells;
      if (!map.has(id)) {
        map.set(id, { id, name, at, contacts: Number(contacts) || 0, sends: Number(sends) || 0, sms: false, rows: [] });
      }
      if (vendor) {
        map.get(id)?.rows.push({ vendor, plan, monthly: Number(monthly) || 0, yearly: Number(yearly) || 0 });
      }
    }
    const imported = [...map.values()];
    if (!imported.length) {
      setSaveStatus(t.importFailed);
      return;
    }
    persistSaves([...imported, ...saves.filter((entry) => !map.has(entry.id))]);
    setSaveStatus(t.imported.replace("{count}", String(imported.length)));
  }, [persistSaves, saves, t.importFailed, t.imported]);

  const showExtras = projectionRows.length > 0 || saves.length > 0 || Boolean(saveStatus);

  return (
    <section
      id="calculator"
      className="ss-tool"
      aria-label={t.toolLabel}
      data-operation="dataset-query"
      data-capability="platform-cost-calculator"
      data-state={kitState}
      data-tool-state={phase}
    >
      <div className="ss-tool-body" data-split>
        <div className="ss-tool-part">
          <div className="tool-fields">
            <div className="tool-field">
              <label className="tool-field__label" htmlFor="contacts">{t.contactsLabel}</label>
              <input
                ref={contactsRef}
                id="contacts"
                name="contacts"
                type="text"
                inputMode="numeric"
                autoComplete="off"
                placeholder={t.contactsPlaceholder}
                className="text-input"
                aria-describedby="contacts-hint contacts-error"
                aria-invalid={errors.contacts ? true : undefined}
                onInput={handleInput}
              />
              <p className="tool-field__hint" id="contacts-hint">{t.contactsHint}</p>
              {errors.contacts ? (
                <p className="field__error" id="contacts-error" role="alert">{errors.contacts}</p>
              ) : null}
            </div>
            <div className="tool-field">
              <label className="tool-field__label" htmlFor="emails_per_month">{t.sendsLabel}</label>
              <input
                ref={sendsRef}
                id="emails_per_month"
                name="emails_per_month"
                type="text"
                inputMode="numeric"
                autoComplete="off"
                placeholder={t.sendsPlaceholder}
                className="text-input"
                aria-describedby="sends-hint sends-error"
                aria-invalid={errors.sends ? true : undefined}
                onInput={handleInput}
              />
              <p className="tool-field__hint" id="sends-hint">{t.sendsHint}</p>
              {errors.sends ? (
                <p className="field__error" id="sends-error" role="alert">{errors.sends}</p>
              ) : null}
            </div>
          </div>
          <div className="ss-action">
            <button
              id="price-btn"
              type="button"
              className="ss-primary on-paper"
              aria-disabled={ready ? undefined : true}
              onClick={onPriceButton}
            >
              {t.priceButton}
            </button>
            {!ready ? <p className="ss-hint">{t.priceButtonWaiting}</p> : null}
          </div>
          <p className="ss-hint">{t.runsInBrowser}</p>
          <div className="tool-aside-actions no-print">
            <button type="button" className="link-action link-action--quiet" onClick={runExample}>
              {t.tryExample.replace("{example}", t.exampleInputs)}
            </button>
            {receipt ? (
              <button type="button" className="link-action link-action--quiet" onClick={startOver}>
                {t.startOver}
              </button>
            ) : null}
          </div>
        </div>
        <div className="ss-tool-part">
          {receipt ? (
            <div
              className="receipt print-receipt"
              id="result"
              role="region"
              aria-label={focusVendor ? t.receiptTitleFocused : t.receiptTitle}
              aria-live="polite"
              data-tool-output="receipt"
              data-tool-state={phase}
            >
              <p className="print-brand">{brandName} — prices captured 3 Dec 2026</p>
              <h2 className="receipt__title">{focusVendor ? t.receiptTitleFocused : t.receiptTitle}</h2>
              <ol className="receipt__rows">
                {sortedLines.map((line, index) => {
                  const best = index === 0;
                  const focused = line.vendor === focusVendor;
                  const capture = rateCaptures[line.vendor];
                  return (
                    <li
                      key={line.vendor}
                      className={`receipt-row${best ? " receipt-row--best" : ""}${focused ? " receipt-row--focus" : ""}`}
                    >
                      <div className="receipt-row__head">
                        <span className="receipt-row__vendor">{line.vendor}</span>
                        <span className="receipt-row__plan">{line.plan}</span>
                        {best ? <span className="stamp stamp--best">{t.cheapest}</span> : null}
                        {line.beyondCapture ? <span className="stamp stamp--confirm">{t.confirmStamp}</span> : null}
                        {line.approximate && !line.beyondCapture ? <span className="stamp">{t.estimateStamp}</span> : null}
                      </div>
                      <div className="receipt-row__amount">{fmtPrice(line.monthly)} /mo</div>
                      <div className="receipt-row__yearly">{line.yearly > 0 ? `${fmtPrice(line.yearly)} /yr` : ""}</div>
                      <p className="receipt-row__meta">
                        {t.perContact.replace("{rate}", rates[line.vendor] ?? "$0")} ·{" "}
                        {t.checkedOn.replace("{date}", line.capturedOn)} ·{" "}
                        {capture ? (
                          <a href={capture.sourceUrl} target="_blank" rel="nofollow sponsored noopener">
                            {t.pricingPageLink}
                          </a>
                        ) : null}
                      </p>
                      {line.warning ? <p className="receipt-row__warning">{line.warning}</p> : null}
                    </li>
                  );
                })}
              </ol>
              {spread > 0 ? <p className="receipt__spread">{t.spreadLine.replace("{spread}", fmtPrice(spread))}</p> : null}
              <p className="receipt__method">{receipt.method}</p>
              {receipt.notices.length > 0 ? (
                <ul className="receipt__notes">
                  {receipt.notices.map((notice, index) => <li key={index}>{notice}</li>)}
                </ul>
              ) : null}
              {receipt.footnotes.length > 0 ? (
                <ul className="receipt__notes">
                  {receipt.footnotes.map((footnote, index) => <li key={index}>{footnote}</li>)}
                </ul>
              ) : null}
              <p className="receipt__disclosure">{t.affiliateNote}</p>
              <div className="receipt__actions no-print">
                <button type="button" className="link-action" onClick={downloadReceiptCsv} data-shipsite-export>
                  {t.downloadCsv}
                </button>
                <button type="button" className="link-action" onClick={() => window.print()} data-shipsite-export>
                  {t.printReceipt}
                </button>
                <button type="button" className="link-action" onClick={() => setShowSaveForm((open) => !open)}>
                  {t.saveComparison}
                </button>
              </div>
              {showSaveForm ? (
                <form
                  className="save-form no-print"
                  onSubmit={(event) => {
                    event.preventDefault();
                    saveCurrent();
                  }}
                >
                  <label className="tool-field__label" htmlFor="save-name">{t.saveNameLabel}</label>
                  <input
                    id="save-name"
                    className="text-input"
                    value={saveName}
                    onChange={(event) => setSaveName(event.target.value)}
                    placeholder={t.saveNamePlaceholder}
                    maxLength={80}
                  />
                  <button type="submit" className="ss-primary on-paper mini">{t.saveButton}</button>
                </form>
              ) : null}
            </div>
          ) : phase === "processing" ? (
            <div className="receipt__working" id="result" role="status" data-tool-state="processing">
              {t.calculating}
            </div>
          ) : phase === "runtime_error" ? (
            <div className="receipt__error" id="result" role="alert" data-tool-state="runtime_error">
              {t.runtimeError}
            </div>
          ) : null}
        </div>
      </div>
      <details className="ss-tool-more no-print">
        <summary>{t.moreOptionsLabel}</summary>
        <div className="ss-tool-more-body">
          <label className="tool-check">
            <input
              type="checkbox"
              className="check"
              checked={sms}
              onChange={(event) => toggleSms(event.target.checked)}
            />
            <span>{t.smsAddOn}</span>
          </label>
          <p className="ss-hint">{t.smsAddOnHint}</p>
          <p className="ss-hint">{t.currencyNote}</p>
        </div>
      </details>
      {showExtras ? (
        <div className="ss-tool-extras">
          {projectionRows.length > 0 ? (
            <div className="projection">
              <h2 className="receipt__title">{t.projectionTitle}</h2>
              <p className="receipt__method">{t.projectionNote}</p>
              <div className="table-scroll">
                <table className="projection__table">
                  <thead>
                    <tr>
                      <th scope="col">{t.projectionMonth}</th>
                      {sortedLines.map((line) => (
                        <th scope="col" key={line.vendor}>{line.vendor}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {projectionRows.map((row) => (
                      <tr key={row.month}>
                        <th scope="row">{row.month}</th>
                        {row.columns.map((column) => (
                          <td className="num" key={column.vendor}>
                            {fmtPrice(column.charge)}
                            <small>{t.projectionRunning} {fmtPrice(column.running)}</small>
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : null}
          {saves.length > 0 || saveStatus ? (
            <div className="saves">
              {saves.length > 0 ? (
                <>
                  <h2 className="receipt__title">{t.savedComparisonsTitle}</h2>
                  <ul className="save-list">
                    {saves.map((entry) => (
                      <li key={entry.id}>
                        <div>
                          <div className="save-list__name">{entry.name}</div>
                          <div className="save-list__meta">
                            {t.savedMeta
                              .replace("{contacts}", fmtInt(entry.contacts))
                              .replace("{sends}", fmtInt(entry.sends))
                              .replace("{date}", entry.at)}
                          </div>
                        </div>
                        <div className="save-list__actions no-print">
                          <button type="button" className="link-action" onClick={() => loadSaved(entry)}>
                            {t.loadAction}
                          </button>
                          <button type="button" className="link-action" onClick={() => deleteSaved(entry.id)}>
                            {t.deleteAction}
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>
                  <div className="receipt__actions no-print">
                    <button type="button" className="link-action" onClick={exportSavesCsv} data-shipsite-export>
                      {t.exportAllCsv}
                    </button>
                    <label className="link-action" htmlFor="import-saves">{t.importSaves}</label>
                    <input
                      ref={importRef}
                      id="import-saves"
                      type="file"
                      accept=".csv,text/csv"
                      className="import-input"
                      onChange={(event) => {
                        const file = event.target.files?.[0];
                        if (file) void importSavesCsv(file);
                        event.target.value = "";
                      }}
                    />
                  </div>
                </>
              ) : null}
              {saveStatus ? <p className="status-line" role="status" data-ok="true">{saveStatus}</p> : null}
            </div>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}
