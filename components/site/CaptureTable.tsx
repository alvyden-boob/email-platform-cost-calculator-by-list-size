// Dated capture tables, two shapes in one file:
// 1. CaptureTable (named export) — the updates log's dataset table: plain
//    columns and string rows with one lastCheckedAt, sources listed beside
//    the date. UpdatesPage renders CAPTURE_TABLE through it.
// 2. CaptureDataTable (default export) — a table straight from an approved
//    copy `table` field (caption, columns, rows with status/sourceUrl,
//    lastCheckedAt). It renders the caption, marks unconfirmed rows, can pick
//    out the cheapest dollar cell in each row (markCheapest), stamps
//    verified/derived cells, and adds one provenance line under the table:
//    the row source links, plus the checked date stated once (pass
//    dateInCaption when the caption already carries the date).
// Both scroll inside their own box on a phone. Server component, no state.

import { Fragment } from "react";
import { uiStringsFor } from "../../lib/ui-strings";

type CaptureRow = {
  cells: string[];
  status?: string;
  observedAt?: string;
  sourceUrl?: string;
};

export type CaptureTableData = {
  caption: string;
  columns: string[];
  rows: CaptureRow[];
  lastCheckedAt: string;
};

export type CaptureDataset = {
  columns: string[];
  rows: string[][];
  lastCheckedAt: string;
};

function humanDate(iso: string): string {
  return new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}

function hostLabel(href: string): string {
  try {
    return new URL(href).hostname.replace(/^www\./, "");
  } catch {
    return href;
  }
}

function parseDollars(cell: string): number | null {
  const match = /^\$(\d[\d,]*(?:\.\d+)?)/.exec(cell.trim());
  return match ? Number(match[1].replace(/,/g, "")) : null;
}

/* ---- The updates log's dataset table (UpdatesPage's CaptureTable) ---- */

export function CaptureTable(props: {
  dataset: CaptureDataset;
  strings?: ReturnType<typeof uiStringsFor>;
  sources?: { label: string; href: string }[];
}) {
  const { dataset, sources = [] } = props;
  return (
    <figure className="figure table-figure">
      <div className="table-scroll">
        <table className="data-table data-table--paper">
          <thead>
            <tr>
              {dataset.columns.map((column) => (
                <th scope="col" key={column}>
                  {column}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {dataset.rows.map((row, rowIndex) => (
              <tr key={rowIndex}>
                {row.map((cell, cellIndex) => (
                  <td key={cellIndex}>{cell}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <figcaption className="capture-table__checked">
        <span>
          <time dateTime={dataset.lastCheckedAt}>
            Last checked {humanDate(dataset.lastCheckedAt)}
          </time>
        </span>
        {sources.length ? (
          <span className="capture-table__sources">
            Sources:{" "}
            {sources.map((source, index) => (
              <Fragment key={source.href}>
                {index > 0 ? ", " : ""}
                <a href={source.href} target="_blank" rel="noopener">
                  {source.label}
                </a>
              </Fragment>
            ))}
          </span>
        ) : null}
      </figcaption>
    </figure>
  );
}

/* ---- The approved-copy table renderer (default export) ---- */

export default function CaptureDataTable({
  table,
  sourceLabel,
  sourceRel = "nofollow sponsored noopener",
  dateInCaption = false,
  markCheapest = false,
  minWidth,
}: {
  table: CaptureTableData;
  sourceLabel?: string;
  sourceRel?: string;
  dateInCaption?: boolean;
  markCheapest?: boolean;
  minWidth?: number;
}) {
  // One link per source host: several rows often cite the same comparison
  // site under different paths, and the provenance line names each host once.
  const sourceHosts = new Map<string, string>();
  for (const row of table.rows) {
    if (!row.sourceUrl) continue;
    const host = hostLabel(row.sourceUrl);
    if (!sourceHosts.has(host)) sourceHosts.set(host, row.sourceUrl);
  }
  const sources = Array.from(sourceHosts.entries()).map(([host, href]) => ({ host, href }));
  return (
    <figure className="figure table-figure">
      <div className="table-scroll">
        <table className="data-table" style={minWidth ? { minWidth: `${minWidth}px` } : undefined}>
          <caption>{table.caption}</caption>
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
            {table.rows.map((row) => {
              let cheapestIndex = -1;
              if (markCheapest) {
                let cheapest: number | null = null;
                row.cells.forEach((cell, index) => {
                  const value = parseDollars(cell);
                  if (value !== null && (cheapest === null || value < cheapest)) {
                    cheapest = value;
                    cheapestIndex = index;
                  }
                });
              }
              return (
                <tr
                  key={`${row.cells[0] ?? ""}|${row.observedAt ?? ""}`}
                  className={row.status === "unconfirmed" ? "row-unconfirmed" : undefined}
                >
                  <th scope="row">{row.cells[0]}</th>
                  {row.cells.slice(1).map((cell, cellIndex) => (
                    <td
                      key={cellIndex}
                      className={cellIndex + 1 === cheapestIndex ? "cell-cheapest" : undefined}
                    >
                      {cell === "verified" || cell === "derived" ? (
                        <span className="stamp">{cell}</span>
                      ) : (
                        cell
                      )}
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <figcaption className="muted table-source">
        {sources.length ? (
          <>
            Source{sources.length > 1 ? "s" : ""}:{" "}
            {sources.map(({ host, href }, index) => (
              <Fragment key={href}>
                {index > 0 ? ", " : ""}
                <a href={href} target="_blank" rel={sourceRel}>
                  {sources.length === 1 && sourceLabel ? sourceLabel : host}
                </a>
              </Fragment>
            ))}
            {dateInCaption ? "." : ","}
          </>
        ) : null}
        {dateInCaption ? null : (
          <>
            {" "}checked{" "}
            <time dateTime={table.lastCheckedAt}>{humanDate(table.lastCheckedAt)}</time>.
          </>
        )}
      </figcaption>
    </figure>
  );
}
