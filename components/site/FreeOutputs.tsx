"use client";

// The calculator's free outputs, all local: the receipt actions (a CSV built
// in the browser from the receipt in state, a print-styled PDF via the
// browser's own print), the 12-month projection, and the "Saved comparisons"
// list held in localStorage under "emcc-saved" (max 10, newest first) and
// written on every change. No account, no quota, no /api call — the site is
// all-free (owner decision 2026-12-09); its money is affiliate commissions,
// disclosed beside the results.

import { formatMessage, type UiStrings } from "../../lib/ui-strings";
import { buildProjection } from "../../lib/projection";
import { savesToCsv, parseSavesCsv, type SavedComparison } from "../../lib/saves";
import { CAPTURED_ON_LABEL } from "../../lib/rates";

export type SavedRow = {
  id: string;
  name: string;
  contacts: number;
  sends: number | null;
  billing: "monthly" | "yearly";
  sms: boolean;
  savedAt: string;
  receipt: { lines: { vendor: string; plan: string; monthly: number; yearly: number }[] };
};

export const SAVED_KEY = "emcc-saved";
export const SAVED_LIMIT = 10;

function csvCell(value: string): string {
  return /[",\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value;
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
export { downloadCsvFile };

function savedRowToComparison(row: SavedRow): SavedComparison {
  return {
    id: row.id,
    name: row.name,
    at: row.savedAt,
    contacts: row.contacts,
    sends: row.sends ?? 0,
    sms: row.sms,
    rows: row.receipt.lines.map((line) => ({
      vendor: line.vendor,
      plan: line.plan,
      monthly: line.monthly,
      yearly: line.yearly,
    })),
  };
}

/** The whole saved list as CSV — computed in the browser, same shape the CSV import reads. */
export function savedRowsCsv(rows: SavedRow[]): string {
  return savesToCsv(rows.map(savedRowToComparison));
}

/** One receipt as CSV — computed in the browser from the receipt in state. */
export function receiptCsv(
  receipt: {
    lines: { vendor: string; plan: string; monthly: number; yearly: number }[];
    totalMonthly: number;
    totalYearly: number;
  },
  inputs: { contacts: number; sends: number | null },
): string {
  const lines: string[] = [
    "Email marketing cost comparison",
    `Contacts,${inputs.contacts}`,
    `Monthly emails,${inputs.sends ?? ""}`,
    `Captured,${CAPTURED_ON_LABEL}`,
    "",
    "Platform,Plan,Monthly USD,Yearly USD",
  ];
  for (const line of receipt.lines) {
    lines.push([line.vendor, line.plan, line.monthly.toFixed(2), line.yearly.toFixed(2)].map(csvCell).join(","));
  }
  lines.push(`Total,,${receipt.totalMonthly.toFixed(2)},${receipt.totalYearly.toFixed(2)}`);
  return lines.join("\n");
}

/** The save/export controls that live inside the receipt, beside its figures. */
export function ReceiptActions({
  t,
  busy,
  saveFormOpen,
  saveName,
  message,
  onToggleSaveForm,
  onSaveName,
  onSave,
  onExportCsv,
  onExportPdf,
}: {
  t: UiStrings;
  busy: string | null;
  saveFormOpen: boolean;
  saveName: string;
  message: string;
  onToggleSaveForm: () => void;
  onSaveName: (value: string) => void;
  onSave: () => void;
  onExportCsv: () => void;
  onExportPdf: () => void;
}) {
  return (
    <div className="receipt__paid">
      <p className="receipt__actions receipt__actions--paid">
        <button type="button" id="export-csv" className="btn btn--quiet" onClick={onExportCsv} disabled={busy === "csv"}>
          {t.downloadCsv}
        </button>
        <button type="button" id="export-pdf" className="btn btn--quiet" onClick={onExportPdf} disabled={busy === "pdf"}>
          {t.printReceipt}
        </button>
        <button
          type="button"
          id="toggle-save"
          className="quiet-link receipt__save-toggle"
          onClick={onToggleSaveForm}
          aria-expanded={saveFormOpen}
        >
          {t.saveComparison}
        </button>
      </p>
      {saveFormOpen ? (
        <form
          className="save-form"
          onSubmit={(event) => {
            event.preventDefault();
            onSave();
          }}
        >
          <label className="field-label" htmlFor="scenario-name">
            {t.saveNameLabel}
          </label>
          <div className="save-form__row">
            <input
              id="scenario-name"
              className="input"
              type="text"
              value={saveName}
              placeholder={t.saveNamePlaceholder}
              onChange={(event) => onSaveName(event.target.value)}
            />
            <button type="submit" className="btn btn--primary" disabled={busy === "save"}>
              {t.saveAction}
            </button>
          </div>
        </form>
      ) : null}
      {message ? (
        <p className="receipt__status" role="status">
          {message}
        </p>
      ) : null}
    </div>
  );
}

function money(value: number): string {
  return `$${value.toFixed(2)}`;
}

/** The 12-month view: the same captured rates laid out month by month. Free. */
export function ProjectionSection({
  t,
  receipt,
}: {
  t: UiStrings;
  receipt: { lines: { vendor: string; monthly: number; yearly?: number | null; annualCaptured?: boolean }[] } | null;
}) {
  return (
    <div className={receipt && receipt.lines.length ? "panel paper projection" : "projection projection--idle"}>
      <h3 className="entitlements__title">{t.projectionTitle}</h3>
      {receipt && receipt.lines.length ? (
        <>
          <p className="price-chip">
            <span className="stamp stamp--outline">{t.projectionIncluded}</span>
          </p>
          <div className="projection__scroll">
            <table className="projection__table">
              <thead>
                <tr>
                  <th scope="col">{t.projectionMonth}</th>
                  {receipt.lines.map((line) => (
                    <th key={line.vendor} scope="col">
                      {line.vendor}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {buildProjection(
                  receipt.lines.map((line) => ({
                    vendor: line.vendor,
                    monthly: line.monthly,
                    yearly: line.yearly ?? undefined,
                    annualCaptured: line.annualCaptured ?? false,
                  })),
                ).map((row) => (
                  <tr key={row.month}>
                    <th scope="row">{row.month}</th>
                    {row.columns.map((column) => (
                      <td key={column.vendor}>
                        <span className="projection__charge">{money(column.charge)}</span>
                        <span className="projection__running">{money(column.running)}</span>
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="field-hint">{t.projectionNote}</p>
        </>
      ) : (
        <p className="entitlements__gate">{t.projectionGate}</p>
      )}
    </div>
  );
}

/** The local "Saved comparisons" list: name, load, CSV export, delete — all in this browser. */
export function SavedComparisonsSection({
  t,
  saved,
  onLoad,
  onDelete,
  onExportRow,
  onExportAll,
  onImport,
}: {
  t: UiStrings;
  saved: SavedRow[];
  onLoad: (row: SavedRow) => void;
  onDelete: (id: string) => void;
  onExportRow: (row: SavedRow) => void;
  onExportAll: () => void;
  onImport: (rows: SavedRow[]) => void;
}) {
  async function importFile(file: File): Promise<void> {
    const rows = parseSavesCsv(await file.text()).map((save) => ({
      id: save.id,
      name: save.name,
      contacts: save.contacts,
      sends: save.sends || null,
      billing: "monthly" as const,
      sms: save.sms,
      savedAt: save.at || new Date().toISOString(),
      receipt: { lines: save.rows },
    }));
    onImport(rows);
  }

  return (
    <div
      className={
        saved.length === 0 ? "saved-scenarios saved-scenarios--idle" : "panel paper saved-scenarios"
      }
      role="region"
      aria-label={t.savedComparisonsTitle}
    >
      <h3 className="entitlements__title">{t.savedComparisonsTitle}</h3>
      {saved.length === 0 ? (
        <p className="entitlements__gate">{t.savedComparisonsEmpty}</p>
      ) : (
        <>
          <p className="field-hint">{formatMessage(t.savedCountLine, { count: saved.length })}</p>
          <ul className="saved-scenarios__list">
            {saved.map((row) => (
              <li key={row.id} className="saved-scenarios__row">
                <div className="saved-scenarios__main">
                  <span className="saved-scenarios__name">{row.name}</span>
                  <span className="saved-scenarios__meta">
                    {formatMessage(t.savedMeta, {
                      contacts: row.contacts.toLocaleString("en-US"),
                      sends: row.sends === null ? "—" : row.sends.toLocaleString("en-US"),
                      date: row.savedAt.slice(0, 10),
                    })}
                  </span>
                </div>
                <div className="saved-scenarios__actions">
                  <button type="button" className="quiet-link" onClick={() => onLoad(row)}>
                    {t.loadAction}
                  </button>
                  <button type="button" className="quiet-link" onClick={() => onExportRow(row)}>
                    {t.scenarioExportCsv}
                  </button>
                  <button type="button" className="quiet-link" onClick={() => onDelete(row.id)}>
                    {t.deleteAction}
                  </button>
                </div>
              </li>
            ))}
          </ul>
          <p className="saved-scenarios__all">
            <button type="button" className="btn btn--quiet" onClick={onExportAll}>
              {t.exportAllCsv}
            </button>{" "}
            <label className="quiet-link" htmlFor="import-saves">
              {t.importSaves}
            </label>
            <input
              id="import-saves"
              className="import-input"
              type="file"
              accept=".csv,text/csv"
              onChange={(event) => {
                const file = event.target.files?.[0];
                if (file) void importFile(file);
                event.target.value = "";
              }}
            />
          </p>
          <p className="field-hint">{t.savesPersistNote}</p>
        </>
      )}
    </div>
  );
}
