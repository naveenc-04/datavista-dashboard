// Facts about a dataset, calculated in the browser. Only these facts (never the rows) are sent for wording.
import { isPrivateColumn } from "./askTypes";
import { isBlank, profileColumns, toNumber } from "./columns";

export type Facts = {
  rows: number;
  columns: number;
  repeatedRows: number;
  missing: { column: string; count: number; percent: number }[];
  numeric: { column: string; min: number; max: number; average: number; total: number }[];
  categories: { column: string; distinct: number; top: { value: string; count: number; percent: number }[] }[];
  correlations: { a: string; b: string; r: number }[];
};

const round = (n: number, places = 2) => Math.round(n * 10 ** places) / 10 ** places;
const percent = (part: number, whole: number) => round((part / whole) * 100, 1);

function correlation(xs: number[], ys: number[]): number | null {
  const n = xs.length;
  if (n < 10) return null;
  const mx = xs.reduce((a, b) => a + b, 0) / n;
  const my = ys.reduce((a, b) => a + b, 0) / n;
  let sxy = 0, sxx = 0, syy = 0;
  for (let i = 0; i < n; i++) {
    sxy += (xs[i] - mx) * (ys[i] - my);
    sxx += (xs[i] - mx) ** 2;
    syy += (ys[i] - my) ** 2;
  }
  return sxx && syy ? sxy / Math.sqrt(sxx * syy) : null;
}

// Row numbers and IDs are labels, not measurements: they are left out of ranges and relationships.
function looksLikeId(name: string, rows: Record<string, unknown>[]): boolean {
  if (/(^|[^a-z])(id|index|serial|sr|no|number)$|[a-z]id$/i.test(name)) return true;
  const nums = rows.map(r => toNumber(r[name])).filter((n): n is number => n !== null);
  const distinct = new Set(nums).size;
  return (
    distinct >= nums.length * 0.9 &&
    nums.every(Number.isInteger) &&
    Math.max(...nums) - Math.min(...nums) + 1 <= distinct * 1.1
  );
}

export function computeFacts(allRows: Record<string, unknown>[], allColumns: string[]): Facts {
  const columns = allColumns.filter(c => !isPrivateColumn(c));
  const rows = allRows;
  const profile = profileColumns(rows, columns);
  const repeatedRows =
    rows.length - new Set(rows.map(r => JSON.stringify(columns.map(c => r[c])))).size;

  const numericCols = profile.filter(p => p.type === "number" && !looksLikeId(p.name, rows));
  const numeric = numericCols.slice(0, 12).flatMap(p => {
    const nums = rows.map(r => toNumber(r[p.name])).filter((n): n is number => n !== null);
    if (!nums.length) return [];
    const total = nums.reduce((a, b) => a + b, 0);
    return [{
      column: p.name,
      min: round(nums.reduce((a, b) => Math.min(a, b))),
      max: round(nums.reduce((a, b) => Math.max(a, b))),
      average: round(total / nums.length),
      total: round(total),
    }];
  });

  const categories = profile
    // ID-like columns (nearly every row different) say nothing as categories, and could expose names.
    .filter(p => p.type === "text" && p.distinct > 1 && p.distinct <= 50 && p.distinct <= rows.length / 2)
    .slice(0, 6)
    .map(p => {
      const counts = new Map<string, number>();
      for (const r of rows) if (!isBlank(r[p.name])) {
        const key = String(r[p.name]).trim().slice(0, 40);
        counts.set(key, (counts.get(key) || 0) + 1);
      }
      const filled = rows.length - p.missing;
      const top = Array.from(counts, ([value, count]) => ({ value, count, percent: percent(count, filled) }))
        .sort((a, b) => b.count - a.count || a.value.localeCompare(b.value))
        .slice(0, 3);
      return { column: p.name, distinct: p.distinct, top };
    });

  // Pairs are only compared on rows where both values exist. ID-like columns are skipped.
  const candidates = numericCols.filter(p => p.distinct < rows.length * 0.98).slice(0, 8);
  const correlations: Facts["correlations"] = [];
  for (let i = 0; i < candidates.length; i++)
    for (let j = i + 1; j < candidates.length; j++) {
      const xs: number[] = [], ys: number[] = [];
      for (const r of rows) {
        const x = toNumber(r[candidates[i].name]), y = toNumber(r[candidates[j].name]);
        if (x !== null && y !== null) { xs.push(x); ys.push(y); }
      }
      const r = correlation(xs, ys);
      if (r !== null && Math.abs(r) >= 0.7)
        correlations.push({ a: candidates[i].name, b: candidates[j].name, r: round(r) });
    }
  correlations.sort((a, b) => Math.abs(b.r) - Math.abs(a.r));

  return {
    rows: rows.length,
    columns: columns.length,
    repeatedRows,
    missing: profile
      .filter(p => p.missing > 0)
      .map(p => ({ column: p.name, count: p.missing, percent: percent(p.missing, rows.length) }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5),
    numeric,
    categories,
    correlations: correlations.slice(0, 2),
  };
}

/** Plain-English insights written by code. Shown instantly, and used if the AI is unavailable. */
export function calculatedInsights(f: Facts): string[] {
  const out: string[] = [];
  out.push(
    `The data has ${f.rows} rows and ${f.columns} columns` +
      (f.repeatedRows ? `, and ${f.repeatedRows} of the rows are repeats of another row.` : ", with no repeated rows."),
  );
  if (f.missing.length) {
    const m = f.missing[0];
    out.push(`${m.column} has the most blank values: ${m.count} (${m.percent}% of rows).`);
  } else out.push("No column has blank values.");
  const c = f.categories[0];
  if (c) out.push(`In ${c.column}, "${c.top[0].value}" is the most common value, in ${c.top[0].count} rows (${c.top[0].percent}%).`);
  const n = f.numeric.find(x => x.max !== x.min) || f.numeric[0];
  if (n) out.push(`${n.column} ranges from ${n.min} to ${n.max}, with an average of ${n.average}.`);
  const r = f.correlations[0];
  if (r) out.push(`${r.a} and ${r.b} move ${r.r > 0 ? "together" : "in opposite directions"} (correlation ${r.r}), which does not show that one causes the other.`);
  return out.slice(0, 5);
}
