"use client";

// The paid plans' entitlements, wired to the site's own Worker routes —
// POST /api/scenarios (named scenarios, Planner 20 / Pro 100 caps enforced
// server-side), POST /api/exports/csv (30 / 200 a month) and
// POST /api/exports/pdf (the branded Pro report). These are presentational:
// CostCalculator owns the state and the calls, so the actions sit beside the
// receipt they act on. Signed-out visitors get an honest gate that points at
// the pricing page's checkout — never a fake success.

import { useEffect, useRef } from "react";
import { formatMessage, type UiStrings } from "../../lib/ui-strings";
import { buildProjection } from "../../lib/projection";
import { trackEvent } from "../../lib/analytics";

export type ScenarioRow = {
  id: string;
  name: string | null;
  contacts: number;
  sends: number | null;
  billing_period: string | null;
  inputs: { contacts?: number; sends?: number; billing?: string; sms?: boolean } | null;
  result: unknown;
  created_at: string;
};

export type Entitlements = {
  loading: boolean;
  signedIn: boolean;
  plan: string | null;
  quotaUsed: number;
  quotaLimit: number;
  scenarios: ScenarioRow[];
};

export const SIGNED_OUT: Entitlements = {
  loading: false,
  signedIn: false,
  plan: null,
  quotaUsed: 0,
  quotaLimit: 0,
  scenarios: [],
};

export function isPaid(plan: string | null): boolean {
  return plan === "planner" || plan === "planner-annual" || plan === "pro" || plan === "pro-annual";
}

function money(value: number): string {
  return `$${value.toFixed(2)}`;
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
      <div className="receipt__actions receipt__actions--paid">
        <button type="button" id="toggle-save" className="quiet-link" aria-busy={busy === "save"} onClick={onToggleSaveForm}>
          {t.saveScenario}
        </button>
        <button type="button" id="export-csv" className="quiet-link" aria-busy={busy === "csv"} onClick={onExportCsv}>
          {t.exportCsv}
        </button>
        <button type="button" id="export-pdf" className="quiet-link" aria-busy={busy === "pdf"} onClick={onExportPdf}>
          {t.exportPdf}
        </button>
      </div>
      {saveFormOpen ? (
        <form
          className="save-form"
          onSubmit={(event) => {
            event.preventDefault();
            onSave();
          }}
        >
          <label className="field-label" htmlFor="scenario-name">
            {t.scenarioNameLabel}
          </label>
          <div className="save-form__row">
            <input
              id="scenario-name"
              className="input"
              type="text"
              value={saveName}
              placeholder={t.scenarioNamePlaceholder}
              maxLength={120}
              onChange={(event) => onSaveName(event.target.value)}
            />
            <button type="submit" id="save-scenario" className="btn btn--primary btn--small" disabled={busy === "save"}>
              {t.saveAction}
            </button>
          </div>
        </form>
      ) : null}
      {message ? (
        <p className="tool__note" role="status">
          {message}
        </p>
      ) : null}
    </div>
  );
}

/** The side-by-side 12-month projection, from the same captured rates as the receipt. */
export function ProjectionSection({ t, receipt }: { t: UiStrings; receipt: { lines: { vendor: string; monthly: number; yearly?: number; annualCaptured?: boolean }[] } | null }) {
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
                ).map(
                  (row) => (
                    <tr key={row.month}>
                      <th scope="row">{row.month}</th>
                      {row.columns.map((column) => (
                        <td key={column.vendor}>
                          <span className="projection__charge">{money(column.charge)}</span>
                          <span className="projection__running">{money(column.running)}</span>
                        </td>
                      ))}
                    </tr>
                  ),
                )}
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

/** The saved-comparison list with its per-row actions (load, CSV, delete). */
export function SavedScenariosSection({
  t,
  entitlements,
  busy,
  onLoad,
  onDelete,
  onExportRow,
  onExportAll,
}: {
  t: UiStrings;
  entitlements: Entitlements;
  busy: string | null;
  onLoad: (row: ScenarioRow) => void;
  onDelete: (id: string) => void;
  onExportRow: (row: ScenarioRow) => void;
  onExportAll: () => void;
}) {
  const paid = isPaid(entitlements.plan);
  // paywall_shown for the saved-scenarios gate: once per occurrence, on the
  // transition into the gated (signed-out or free) state — never per render.
  const gateFired = useRef(false);
  useEffect(() => {
    if (paid || entitlements.loading) {
      gateFired.current = false;
      return;
    }
    if (gateFired.current) return;
    gateFired.current = true;
    trackEvent("paywall_shown", { tool: "cost-calculator", where: "scenario-save" });
  }, [paid, entitlements.loading]);
  return (
    <div className="panel paper saved-scenarios" role="region" aria-label={t.scenariosListLabel}>
      <div className="saved-scenarios__head">
        <h3 className="entitlements__title">{t.scenariosTitle}</h3>
        {paid ? (
          <p className="field-hint">
            {formatMessage(t.scenarioQuotaLine, { used: entitlements.quotaUsed, limit: entitlements.quotaLimit })}
          </p>
        ) : null}
      </div>
      {!paid ? (
        <div className="entitlements__gatebox">
          <p className="entitlements__gate">{t.scenariosGateBody}</p>
          <a className="quiet-link gate-cta" href="/pricing/">
            {t.projectionGateCta}
          </a>
        </div>
      ) : entitlements.scenarios.length === 0 ? (
        <p className="entitlements__gate">{t.scenariosEmpty}</p>
      ) : (
        <>
          <ul className="saved-scenarios__list">
            {entitlements.scenarios.map((row) => (
              <li key={row.id} className="saved-scenarios__row">
                <div className="saved-scenarios__main">
                  <span className="saved-scenarios__name">{row.name || t.scenarioUntitled}</span>
                  <span className="saved-scenarios__meta">
                    {Number(row.contacts).toLocaleString("en-US")} contacts · saved {String(row.created_at).slice(0, 10)}
                  </span>
                </div>
                <div className="saved-scenarios__actions">
                  <button type="button" className="quiet-link" aria-busy={busy === "load"} onClick={() => onLoad(row)}>
                    {t.scenarioLoad}
                  </button>
                  <button
                    type="button"
                    className="quiet-link"
                    aria-busy={busy === "csv"}
                    onClick={() => onExportRow(row)}
                  >
                    {t.scenarioExportCsv}
                  </button>
                  <button type="button" className="quiet-link" onClick={() => onDelete(row.id)}>
                    {t.scenarioDelete}
                  </button>
                </div>
              </li>
            ))}
          </ul>
          {entitlements.scenarios.length > 1 ? (
            <p className="saved-scenarios__all">
              <button type="button" className="quiet-link" aria-busy={busy === "csv"} onClick={onExportAll}>
                {t.exportAllCsv}
              </button>
            </p>
          ) : null}
        </>
      )}
    </div>
  );
}
