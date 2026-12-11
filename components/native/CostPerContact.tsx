"use client";

// The cost-per-contact panel beside the Mailchimp billing explainer: the
// same captured rates the calculator uses, divided per contact, once the
// visitor types a count. Pure math from lib/rates — nothing leaves the
// browser.
import { useMemo, useState } from "react";

import { buildQuotes, CAPTURED_ON_LABEL } from "@/lib/rates";
import type { UiStrings } from "@/lib/ui-strings";

type Props = { strings: UiStrings };

// The contact range the calculator's own validation promises the visitor.
const CPC_MAX_CONTACTS = 1_000_000;

const fmtRate = (rate: number): string => {
  if (rate === 0) return "$0";
  return rate >= 0.01 ? `$${rate.toFixed(2)}` : `$${rate.toFixed(4)}`;
};

const fmtUsd = (value: number): string =>
  `$${value.toLocaleString("en-US", { maximumFractionDigits: 0 })}`;

export default function CostPerContact({ strings: t }: Props) {
  const [raw, setRaw] = useState("");
  const contacts = Number(raw.replace(/[^0-9]/g, ""));
  const valid = raw.trim() !== "" && contacts >= 1 && contacts <= CPC_MAX_CONTACTS;

  const rows = useMemo(() => {
    if (!valid) return [];
    return buildQuotes(contacts, null, { sms: false }).lines.map((line) => {
      const beyondCapture = (line as { beyondCapture?: boolean }).beyondCapture === true;
      return {
        vendor: line.vendor,
        plan: line.plan,
        monthly: line.monthly,
        perContact: beyondCapture ? null : line.monthly / contacts,
      };
    });
  }, [contacts, valid]);

  return (
    <div className="ledger cpc">
      <h3 className="receipt__title">{t.cpcTitle}</h3>
      <div className="tool-field">
        <label className="tool-field__label" htmlFor="cpc-contacts">
          {t.contactsLabel}
        </label>
        <input
          id="cpc-contacts"
          className="text-input"
          type="number"
          min={1}
          inputMode="numeric"
          placeholder={t.contactsPlaceholder}
          value={raw}
          onChange={(event) => setRaw(event.target.value)}
        />
      </div>
      {valid ? (
        <div className="table-scroll">
          <table className="cpc-table">
            <thead>
              <tr>
                <th scope="col">{t.cpcVendorHead}</th>
                <th scope="col">{t.cpcPlanHead}</th>
                <th scope="col" className="num">
                  {t.cpcPerContactHead}
                </th>
                <th scope="col" className="num">
                  {t.cpcTotalHead}
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.vendor}>
                  <th scope="row">{row.vendor}</th>
                  <td>{row.plan}</td>
                  <td className="num">{row.perContact === null ? "—" : fmtRate(row.perContact)}</td>
                  <td className="num">{fmtUsd(row.monthly)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="receipt__working">{t.cpcEmpty}</p>
      )}
      <p className="receipt__spread">{t.cpcNote.replace("{date}", CAPTURED_ON_LABEL)}</p>
    </div>
  );
}
