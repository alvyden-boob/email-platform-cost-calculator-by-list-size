"use client";

// The dated capture table: the site's own table of per-vendor pricing
// captures, searchable through the pricing-captures capability's
// dataset-query operation. The rows are already published on this page; the
// runner only filters them. Every word the table itself prints comes from
// ui-strings; the data comes from the approved copy.

import { Fragment, useEffect, useState } from "react";
import { capabilityContracts, capabilityRunners } from "../../lib/capabilities";
import { formatMessage, type UiStrings } from "../../lib/ui-strings";

const CONTRACT = capabilityContracts.find((contract) => contract.id === "pricing-captures");
const FALLBACK_PARAMS: Record<string, string | number | boolean | string[]> = { searchColumns: ["0", "1", "2"], pageSize: 50 };

export type CaptureDataset = {
  columns: string[];
  rows: string[][];
  lastCheckedAt: string;
};

type FilteredTable = { columns: string[]; rows: { cells: string[] }[]; total: number };

function humanDate(iso: string): string {
  const d = new Date(`${iso}T00:00:00Z`);
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
}

export function CaptureTable({
  dataset,
  strings: t,
  sources,
}: {
  dataset: CaptureDataset;
  strings: UiStrings;
  sources?: { label: string; href: string }[];
}) {
  const [query, setQuery] = useState("");
  const [table, setTable] = useState<FilteredTable | null>(null);
  const [status, setStatus] = useState("");
  const [dataState, setDataState] = useState("empty");

  useEffect(() => {
    let live = true;
    void (async () => {
      const result = await capabilityRunners["pricing-captures"](
        { query },
        {
          params:
            CONTRACT && CONTRACT.params
              ? CONTRACT.params
              : { searchColumns: ["0", "1", "2"], pageSize: 50 },
          dataset: {
            columns: dataset.columns,
            rows: dataset.rows.map((cells) => ({ cells })),
            lastCheckedAt: dataset.lastCheckedAt,
          },
        },
      );
      if (!live) return;
      if (result.status === "success" && result.table) {
        setTable(result.table);
        setStatus(
          formatMessage(t.capturesStatus, {
            shown: result.table.rows.length,
            total: result.table.total,
          }),
        );
        setDataState("success");
      } else if (query.trim() === "") {
        setTable({
          columns: dataset.columns,
          rows: dataset.rows.map((cells) => ({ cells })),
          total: dataset.rows.length,
        });
        setStatus(
          formatMessage(t.capturesStatus, {
            shown: dataset.rows.length,
            total: dataset.rows.length,
          }),
        );
        setDataState("success");
      } else {
        setTable(null);
        setStatus(t.capturesEmpty);
        setDataState("empty");
      }
    })();
    return () => {
      live = false;
    };
  }, [query, dataset, t]);

  return (
    <div
      className="capture-table"
      data-capability="pricing-captures"
      data-operation="dataset-query"
      data-state={dataState}
      data-jtbd-output="captures"
    >
      <div className="capture-table__bar">
        <label className="field-label" htmlFor="capture-search">
          {t.capturesSearchLabel}
        </label>
        <input
          id="capture-search"
          className="input capture-table__input"
          type="search"
          data-jtbd-action="capture-search"
          value={query}
          placeholder={t.capturesSearchPlaceholder}
          onChange={(event) => setQuery(event.target.value)}
        />
      </div>
      <p className="capture-table__status" role="status" aria-live="polite">
        {status}
      </p>
      {table ? (
        <div className="table-scroll">
          <table className="data-table data-table--paper">
            <thead>
              <tr>
                {table.columns.map((column) => (
                  <th scope="col" key={column}>
                    {column}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {table.rows.map((row, index) => (
                <tr key={row.cells.join("|") + index}>
                  {row.cells.map((cell, cellIndex) => (
                    <td key={cellIndex}>{cell}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
      <p className="capture-table__checked">
        <span>
          <time dateTime={dataset.lastCheckedAt}>
            {formatMessage(t.capturedLine, { date: humanDate(dataset.lastCheckedAt) })}
          </time>{" "}
        </span>
        {sources && sources.length > 0 ? (
          <span className="capture-table__sources">
            {sources.map((source) => (
              <Fragment key={source.href}>
                <a href={source.href} target="_blank" rel="noopener">
                  {source.label}
                </a>{" "}
              </Fragment>
            ))}
          </span>
        ) : null}
      </p>
    </div>
  );
}
