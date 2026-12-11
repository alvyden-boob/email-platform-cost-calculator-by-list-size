// The browser-storage contract shared with components/CostCalculator.tsx:
// the calculator writes inputs and saves under these keys after every
// change (P27), and this module reads and writes the same shapes for the
// saved-comparisons page — load, delete, CSV export and CSV import (P35).
// Keep the shapes in sync with the calculator: the same keys, the same
// JSON, the same CSV header and column order.

export const INPUTS_KEY = "emcc-inputs";
export const SAVES_KEY = "emcc-saves";
export const SAVES_CSV_HEADER =
  "save_id,name,saved_at,contacts,sends,platform,plan,monthly_usd,yearly_usd";

export type SavedComparison = {
  id: string;
  name: string;
  at: string;
  contacts: number;
  sends: number;
  sms: boolean;
  rows: { vendor: string; plan: string; monthly: number; yearly: number }[];
};

export type StoredInputs = { contacts: string; sends: string; sms: boolean };

function csvCell(value: string): string {
  return /[",\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value;
}

export function parseCsvLine(line: string): string[] {
  const cells: string[] = [];
  let current = "";
  let quoted = false;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (quoted) {
      if (ch === '"' && line[i + 1] === '"') {
        current += '"';
        i += 1;
      } else if (ch === '"') quoted = false;
      else current += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ",") {
      cells.push(current);
      current = "";
    } else current += ch;
  }
  cells.push(current);
  return cells;
}

export function loadSaves(): SavedComparison[] {
  try {
    const raw = window.localStorage.getItem(SAVES_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((entry): entry is SavedComparison => {
      const e = entry as SavedComparison;
      return (
        typeof e?.id === "string" &&
        typeof e?.name === "string" &&
        typeof e?.at === "string" &&
        Array.isArray(e?.rows)
      );
    });
  } catch {
    return [];
  }
}

export function storeSaves(list: SavedComparison[]): void {
  try {
    window.localStorage.setItem(SAVES_KEY, JSON.stringify(list));
  } catch {
    // Storage blocked or full: the list stays in memory for this visit.
  }
}

export function storeInputs(inputs: StoredInputs): void {
  try {
    window.localStorage.setItem(INPUTS_KEY, JSON.stringify(inputs));
  } catch {
    // Storage blocked: the calculator still opens; the visitor retypes.
  }
}

export function loadInputs(): StoredInputs | null {
  try {
    const raw = window.localStorage.getItem(INPUTS_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoredInputs;
    if (typeof parsed?.contacts !== "string" || typeof parsed?.sends !== "string") return null;
    return parsed;
  } catch {
    return null;
  }
}

export function savesToCsv(list: SavedComparison[]): string {
  const lines = [SAVES_CSV_HEADER];
  for (const save of list) {
    for (const row of save.rows) {
      lines.push(
        [
          save.id,
          save.name,
          save.at,
          String(save.contacts),
          String(save.sends),
          row.vendor,
          row.plan,
          row.monthly.toFixed(2),
          row.yearly.toFixed(2),
        ]
          .map(csvCell)
          .join(",")
      );
    }
  }
  return lines.join("\n");
}

export function downloadSavesCsv(list: SavedComparison[]): void {
  const blob = new Blob([savesToCsv(list)], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "email-cost-comparisons.csv";
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export function parseSavesCsv(text: string): SavedComparison[] {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length < 2) return [];
  const header = parseCsvLine(lines[0]).join(",");
  if (header !== SAVES_CSV_HEADER) return [];
  const out: SavedComparison[] = [];
  const byId = new Map<string, SavedComparison>();
  for (const line of lines.slice(1)) {
    const cells = parseCsvLine(line);
    if (cells.length < 9) continue;
    const [id, name, at, contacts, sends, vendor, plan, monthly, yearly] = cells;
    const monthlyN = Number(monthly);
    const yearlyN = Number(yearly);
    if (!id || !name || !Number.isFinite(monthlyN) || !Number.isFinite(yearlyN)) continue;
    let save = byId.get(id);
    if (!save) {
      save = {
        id,
        name,
        at,
        contacts: Number(contacts) || 0,
        sends: Number(sends) || 0,
        sms: false,
        rows: [],
      };
      byId.set(id, save);
      out.push(save);
    }
    save.rows.push({ vendor, plan, monthly: monthlyN, yearly: yearlyN });
  }
  return out;
}
