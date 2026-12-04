// The paid plans' side-by-side 12-month projection (pricing contract:
// "Side-by-side 12-month projections" — Planner and Pro). Every figure here
// derives from the monthly rates the cost-calculator capability's runner
// already printed on the receipt — nothing new is estimated, the projection
// only lays the same dated rates out month by month so the three platforms
// can be compared over a year.

export type ProjectionColumn = {
  vendor: string;
  /** That month's charge at the captured monthly rate. */
  charge: number;
  /** Total spent with this platform from month 1 through this month. */
  running: number;
};

export type ProjectionRow = {
  month: number;
  columns: ProjectionColumn[];
};

export function buildProjection(lines: { vendor: string; monthly: number }[]): ProjectionRow[] {
  const running = new Map<string, number>();
  for (const line of lines) running.set(line.vendor, 0);
  const rows: ProjectionRow[] = [];
  for (let month = 1; month <= 12; month += 1) {
    rows.push({
      month,
      columns: lines.map((line) => {
        const next = (running.get(line.vendor) ?? 0) + line.monthly;
        running.set(line.vendor, next);
        return { vendor: line.vendor, charge: line.monthly, running: next };
      }),
    });
  }
  return rows;
}
