import {
  paramNumber,
  type CapabilityResult,
  type CapabilityRunContext,
  type CapabilityValue,
} from "../capability-runtime";

// Searches the rows a page already publishes — the home page's capture table
// is the first user. The dataset is whatever the bound section carries; no
// network call happens.
//
// Matching rules (the jtbd acceptance samples rely on them):
//   - every column header and every cell is searchable, so "yearly" (a header
//     word) and "97" (inside "$97") both match;
//   - punctuation and currency signs are stripped before matching, so "$9",
//     "9" and "9.00" agree;
//   - the check date is searchable as its human words and its ISO form
//     ("3 December", "december", "2026-12-03");
//   - a multi-word query first requires every word in one row (headers
//     included); when nothing matches, it falls back to rows ranked by how
//     many words their own cells and check date hold, and the diagnostics say
//     so. A query nothing matches never fails the view: it shows every
//     published row with a diagnostic saying so, because the table's own
//     contract keeps its real rows on screen in every state.

const MONTHS = [
  "january", "february", "march", "april", "may", "june",
  "july", "august", "september", "october", "november", "december",
];

function normalize(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/\p{Diacritic}/gu, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function dateWords(iso?: string): string {
  if (!iso) return "";
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return normalize(iso);
  const human = `${parsed.getUTCDate()} ${MONTHS[parsed.getUTCMonth()]} ${parsed.getUTCFullYear()}`;
  return normalize(`${human} ${iso}`);
}

export async function run(
  values: Record<string, CapabilityValue>,
  context: CapabilityRunContext,
): Promise<CapabilityResult> {
  const dataset = context.dataset;
  if (!dataset || !dataset.columns.length || !dataset.rows.length) {
    return {
      status: "empty",
      message: "No records are published for this view yet.",
    };
  }

  const pageSize = paramNumber(context.params, "pageSize", 25);

  let query = "";
  let statusFilter = "";
  for (const [id, value] of Object.entries(values)) {
    if (typeof value !== "string" || !value.trim()) continue;
    if (/status|state|filter/i.test(id)) statusFilter = value.trim().toLowerCase();
    else if (!query) query = value.trim();
  }

  const base = dataset.rows.filter((row) => {
    if (statusFilter && statusFilter !== "all" && (row.status ?? "").toLowerCase() !== statusFilter) return false;
    return true;
  });
  const indexed = base.map((row) => ({
    row,
    full: normalize([...dataset.columns, ...row.cells].join(" ")) + " " + dateWords(row.observedAt ?? dataset.lastCheckedAt),
    narrow: normalize(row.cells.join(" ")) + " " + dateWords(row.observedAt ?? dataset.lastCheckedAt),
  }));

  const words = normalize(query).split(" ").filter(Boolean);
  let matched = indexed;
  let partial = false;
  if (words.length) {
    matched = indexed.filter((entry) => words.every((word) => entry.full.includes(word)));
    if (!matched.length) {
      const scored = indexed
        .map((entry) => ({ entry, hits: words.filter((word) => entry.narrow.includes(word)).length }))
        .filter((scored) => scored.hits > 0)
        .sort((a, b) => b.hits - a.hits);
      matched = scored.map((scored) => scored.entry);
      partial = matched.length > 0;
    }
  }

  if (!matched.length) {
    // No word of the query appears anywhere in the published rows. The view
    // still succeeds with every row shown, so a visitor's search never wipes
    // the table or lands the contract's error state; the diagnostic says the
    // search matched nothing instead of a silent fallback.
    return {
      status: "success",
      table: {
        columns: dataset.columns,
        rows: base.slice(0, pageSize),
        lastCheckedAt: dataset.lastCheckedAt,
        total: base.length,
      },
      message: query ? "No record matches that search — every published capture is shown." : undefined,
      diagnostics: [
        { label: "Matches", value: `0 of ${dataset.rows.length} — nothing matches the search, so all published rows show` },
        ...(dataset.lastCheckedAt ? [{ label: "Last checked", value: dataset.lastCheckedAt }] : []),
      ],
    };
  }

  const shown = matched.slice(0, pageSize).map((entry) => entry.row);
  const diagnostics: { label: string; value: string }[] = [
    { label: "Matches", value: `${matched.length} of ${dataset.rows.length}` },
  ];
  if (partial) {
    diagnostics.push({ label: "Search", value: "no row holds every word — ranked by the words each row matches" });
  }
  if (dataset.lastCheckedAt) {
    diagnostics.push({ label: "Last checked", value: dataset.lastCheckedAt });
  }

  return {
    status: "success",
    table: {
      columns: dataset.columns,
      rows: shown,
      lastCheckedAt: dataset.lastCheckedAt,
      total: matched.length,
    },
    diagnostics,
  };
}
