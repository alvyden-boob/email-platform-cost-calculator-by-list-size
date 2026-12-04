// The paid plans' side-by-side 12-month projection (pricing contract:
// "Side-by-side 12-month projections" — Planner and Pro). Every figure here
// derives from the dated rates the cost-calculator capability's runner
// already printed on the receipt — nothing new is estimated, the projection
// only lays the same captures out month by month so the three platforms can
// be compared over a year: a platform's monthly rate repeats month to
// month, and where a platform was captured selling an annual plan its
// captured yearly price is charged up front in month 1 (that is how annual
// billing is actually taken).

export type ProjectionColumn = {
  vendor: string;
  /** That month's charge at the captured rates. */
  charge: number;
  /** Total spent with this platform from month 1 through this month. */
  running: number;
};

export type ProjectionRow = {
  month: number;
  columns: ProjectionColumn[];
};

export type ProjectionLine = {
  vendor: string;
  /** The captured monthly rate. */
  monthly: number;
  /** The captured yearly price, when the platform sells one. */
  yearly?: number;
  /** True when the receipt applied this platform's annual term. */
  annualCaptured?: boolean;
};

export function buildProjection(lines: ProjectionLine[]): ProjectionRow[] {
  const running = new Map<string, number>();
  for (const line of lines) running.set(line.vendor, 0);
  const rows: ProjectionRow[] = [];
  for (let month = 1; month <= 12; month += 1) {
    rows.push({
      month,
      columns: lines.map((line) => {
        const annualUpfront = line.annualCaptured && typeof line.yearly === "number" && line.yearly > 0;
        const charge = annualUpfront ? (month === 1 ? (line.yearly as number) : 0) : line.monthly;
        const next = (running.get(line.vendor) ?? 0) + charge;
        running.set(line.vendor, next);
        return { vendor: line.vendor, charge, running: next };
      }),
    });
  }
  return rows;
}
