// All numbers shown to the user are calculated here, never by the language model.
import { Cell, ChartSpec, ResultTable } from "../../src/shared/askTypes";

export type Row = Record<string, unknown>;
export type ColumnProfile = {
  name: string;
  type: "number" | "date" | "text";
  missing: number;
  distinct: number;
  examples: string[];
};

const AGGS = ["count", "sum", "avg", "min", "max", "median", "distinct"] as const;
const OPS = ["eq", "ne", "in", "gt", "gte", "lt", "lte", "contains"] as const;
const BUCKETS = ["day", "month", "year"] as const;
const CHARTS = ["bar", "line", "pie", "none"] as const;

export type Plan = {
  operation: "aggregate" | "rows" | "overview" | "unsupported";
  groupBy: string | null;
  dateBucket: (typeof BUCKETS)[number] | null;
  metrics: { column: string | null; agg: (typeof AGGS)[number] }[];
  filters: { column: string; op: (typeof OPS)[number]; value: string | string[] }[];
  columns: string[];
  sort: { by: string; dir: "asc" | "desc" } | null;
  limit: number | null;
  chart: (typeof CHARTS)[number];
  reason: string;
};

export type Computed = { table: ResultTable | null; chart: ChartSpec | null; notes: string[]; method: string };

const isBlank = (v: unknown) => v === null || v === undefined || String(v).trim() === "";

export function toNumber(v: unknown): number | null {
  if (typeof v === "number") return Number.isFinite(v) ? v : null;
  if (typeof v !== "string") return null;
  const s = v.trim().replace(/^[₹$€£]\s*/, "").replace(/,/g, "");
  if (!/^-?(\d+\.?\d*|\.\d+)(e[+-]?\d+)?$/i.test(s)) return null;
  return Number(s);
}

const isDateText = (v: unknown) =>
  typeof v === "string" && /^\d{4}-\d{1,2}-\d{1,2}/.test(v.trim()) && !Number.isNaN(Date.parse(v));

const round = (n: number) => Math.round(n * 100) / 100;

export function profileColumns(rows: Row[], columns: string[]): ColumnProfile[] {
  return columns.map(name => {
    const values = rows.map(r => r[name]).filter(v => !isBlank(v));
    const distinct = Array.from(new Set(values.map(v => String(v))));
    const share = (test: (v: unknown) => boolean) =>
      values.length ? values.filter(test).length / values.length : 0;
    const type =
      share(v => toNumber(v) !== null) >= 0.8 ? "number" : share(isDateText) >= 0.8 ? "date" : "text";
    return {
      name,
      type,
      missing: rows.length - values.length,
      distinct: distinct.length,
      // Only text categories are shared as examples, capped in number and length.
      examples: type === "text" ? distinct.slice(0, distinct.length <= 20 ? 20 : 5).map(s => s.slice(0, 40)) : [],
    };
  });
}

/** Checks the model's plan against the real columns. Returns null if it cannot be trusted. */
export function validatePlan(raw: any, columns: string[]): Plan | null {
  if (!raw || typeof raw !== "object") return null;
  const has = (c: unknown): c is string => typeof c === "string" && columns.includes(c);
  const pick = <T extends string>(list: readonly T[], v: unknown): v is T => list.includes(v as T);
  const list = (v: unknown): any[] => (Array.isArray(v) ? v : []);
  if (!pick(["aggregate", "rows", "overview", "unsupported"] as const, raw.operation)) return null;

  const metrics: Plan["metrics"] = [];
  for (const m of list(raw.metrics).slice(0, 4)) {
    if (!m || !pick(AGGS, m.agg)) return null;
    if (m.agg !== "count" && !has(m.column)) return null;
    metrics.push({ agg: m.agg, column: has(m.column) ? m.column : null });
  }
  // A dropped filter would silently change the answer, so any bad filter rejects the plan.
  const filters: Plan["filters"] = [];
  for (const f of list(raw.filters)) {
    if (!f || !has(f.column) || !pick(OPS, f.op)) return null;
    const value = Array.isArray(f.value) ? f.value.map(String) : String(f.value ?? "");
    filters.push({ column: f.column, op: f.op, value });
  }
  if (raw.groupBy && !has(raw.groupBy)) return null;
  if (raw.operation === "aggregate" && !metrics.length) return null;

  return {
    operation: raw.operation,
    groupBy: has(raw.groupBy) ? raw.groupBy : null,
    dateBucket: pick(BUCKETS, raw.dateBucket) ? raw.dateBucket : null,
    metrics,
    filters,
    columns: list(raw.columns).filter(has),
    sort:
      raw.sort && typeof raw.sort.by === "string"
        ? { by: raw.sort.by, dir: raw.sort.dir === "asc" ? "asc" : "desc" }
        : null,
    limit: Number.isInteger(raw.limit) && raw.limit > 0 ? Math.min(raw.limit, 100) : null,
    chart: pick(CHARTS, raw.chart) ? raw.chart : "none",
    reason: typeof raw.reason === "string" ? raw.reason.slice(0, 300) : "",
  };
}

function matches(row: Row, f: Plan["filters"][number]): boolean {
  const v = row[f.column];
  if (isBlank(v)) return false;
  const text = String(v).trim().toLowerCase();
  const wanted = (Array.isArray(f.value) ? f.value : [f.value]).map(s => s.trim().toLowerCase());
  const n = toNumber(v);
  const t = toNumber(wanted[0]);
  const same = (w: string) => w === text || (n !== null && toNumber(w) === n);
  if (f.op === "eq" || f.op === "in") return wanted.some(same);
  if (f.op === "ne") return !wanted.some(same);
  if (f.op === "contains") return text.includes(wanted[0]);
  // Numbers compare as numbers; ISO dates compare correctly as text.
  let a: number | string;
  let b: number | string;
  if (n !== null && t !== null) [a, b] = [n, t];
  else if (isDateText(v) && isDateText(wanted[0])) [a, b] = [text, wanted[0]];
  else return false;
  if (f.op === "gt") return a > b;
  if (f.op === "gte") return a >= b;
  if (f.op === "lt") return a < b;
  return a <= b;
}

function aggregate(rows: Row[], m: Plan["metrics"][number]): number | null {
  if (m.column === null) return rows.length;
  const present = rows.map(r => r[m.column!]).filter(v => !isBlank(v));
  if (m.agg === "count") return present.length;
  if (m.agg === "distinct") return new Set(present.map(String)).size;
  const nums = present.map(toNumber).filter((n): n is number => n !== null);
  if (!nums.length) return null;
  if (m.agg === "min") return nums.reduce((a, b) => Math.min(a, b));
  if (m.agg === "max") return nums.reduce((a, b) => Math.max(a, b));
  if (m.agg === "median") {
    const s = [...nums].sort((a, b) => a - b);
    const mid = Math.floor(s.length / 2);
    return round(s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2);
  }
  const sum = nums.reduce((a, b) => a + b, 0);
  return round(m.agg === "sum" ? sum : sum / nums.length);
}

const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
const MONTH_NAME =
  /^(jan(uary)?|feb(ruary)?|mar(ch)?|apr(il)?|may|june?|july?|aug(ust)?|sep(t(ember)?)?|oct(ober)?|nov(ember)?|dec(ember)?)$/i;

function compare(a: Cell, b: Cell): number {
  if (typeof a === "number" && typeof b === "number") return a - b;
  const [x, y] = [String(a), String(b)];
  if (MONTH_NAME.test(x) && MONTH_NAME.test(y))
    return MONTHS.indexOf(x.slice(0, 3).toLowerCase()) - MONTHS.indexOf(y.slice(0, 3).toLowerCase());
  return x.localeCompare(y, undefined, { numeric: true });
}

/** Blank values always go last, whatever the direction. */
function sortBy(rows: Cell[][], index: number, dir: "asc" | "desc") {
  rows.sort((a, b) => {
    if (a[index] === null || b[index] === null) return a[index] === null ? (b[index] === null ? 0 : 1) : -1;
    return dir === "asc" ? compare(a[index], b[index]) : -compare(a[index], b[index]);
  });
}

function groupKey(v: unknown, bucket: Plan["dateBucket"]): string {
  if (isBlank(v)) return "(blank)";
  const s = String(v).trim();
  if (bucket && isDateText(s)) {
    const [y, m, d] = s.split(/[-T ]/);
    const parts = [y, m.padStart(2, "0"), d.padStart(2, "0")];
    return parts.slice(0, { year: 1, month: 2, day: 3 }[bucket]).join("-");
  }
  return s;
}

const metricName = (m: Plan["metrics"][number]) => (m.column ? `${m.agg} of ${m.column}` : "row count");

function describe(plan: Plan): string {
  const what =
    plan.operation === "aggregate"
      ? plan.metrics.map(metricName).join(", ") +
        (plan.groupBy ? ` by ${plan.groupBy}${plan.dateBucket ? ` (${plan.dateBucket})` : ""}` : "")
      : plan.operation === "rows"
        ? "matching rows"
        : "overview of all columns";
  const where = plan.filters
    .map(f => `${f.column} ${f.op} ${Array.isArray(f.value) ? f.value.join("/") : f.value}`)
    .join(" and ");
  const order = plan.sort ? `, sorted by ${plan.sort.by} (${plan.sort.dir})` : "";
  return what + (where ? ` where ${where}` : "") + order + (plan.limit ? `, first ${plan.limit}` : "");
}

export function runPlan(plan: Plan, allRows: Row[], columns: string[]): Computed {
  const rows = allRows.filter(r => plan.filters.every(f => matches(r, f)));
  const notes: string[] = [];
  const method = describe(plan);
  const copies = allRows.length - new Set(allRows.map(r => JSON.stringify(columns.map(c => r[c])))).size;
  if (copies > 0) notes.push(`${copies} repeated row(s) are included in these figures.`);
  if (!rows.length) return { table: null, chart: null, notes: [...notes, "No rows match."], method };

  let header: string[];
  let out: Cell[][];
  const used = new Set<string>();

  if (plan.operation === "overview") {
    header = ["column", "type", "missing", "distinct", "min", "max", "average", "total"];
    out = profileColumns(rows, columns).map(p => {
      const stat = (agg: "min" | "max" | "avg" | "sum") =>
        p.type === "number" ? aggregate(rows, { column: p.name, agg }) : null;
      return [p.name, p.type, p.missing, p.distinct, stat("min"), stat("max"), stat("avg"), stat("sum")];
    });
  } else if (plan.operation === "rows") {
    header = plan.columns.length ? [...plan.columns] : [...columns];
    if (plan.sort && columns.includes(plan.sort.by) && !header.includes(plan.sort.by)) header.push(plan.sort.by);
    out = rows.map(r =>
      header.map(c => (isBlank(r[c]) ? null : (toNumber(r[c]) ?? String(r[c]).slice(0, 200)))),
    );
    const i = plan.sort ? header.indexOf(plan.sort.by) : -1;
    if (i >= 0) sortBy(out, i, plan.sort!.dir);
  } else {
    header = [...(plan.groupBy ? [plan.groupBy] : []), ...plan.metrics.map(metricName)];
    const groups = new Map<string, Row[]>();
    for (const r of rows) {
      const key = plan.groupBy ? groupKey(r[plan.groupBy], plan.dateBucket) : "";
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key)!.push(r);
    }
    out = Array.from(groups, ([key, members]) => [
      ...(plan.groupBy ? [key] : []),
      ...plan.metrics.map(m => aggregate(members, m)),
    ]);
    for (const m of plan.metrics) if (m.column) used.add(m.column);
    // The model may name a column or "sum of x"; accept either. Default: keys in natural order.
    let i = 0;
    let dir: "asc" | "desc" = "asc";
    if (plan.sort) {
      dir = plan.sort.dir;
      if (plan.sort.by !== plan.groupBy) {
        const found = plan.metrics.findIndex(m => m.column === plan.sort!.by || metricName(m) === plan.sort!.by);
        i = (plan.groupBy ? 1 : 0) + Math.max(found, 0);
      }
    }
    sortBy(out, i, dir);
  }

  for (const c of Array.from(used)) {
    const blanks = rows.filter(r => isBlank(r[c])).length;
    const bad = rows.filter(r => !isBlank(r[c]) && toNumber(r[c]) === null).length;
    if (blanks) notes.push(`${blanks} blank value(s) in ${c} were left out, not counted as zero.`);
    if (bad && plan.metrics.some(m => m.column === c && !["count", "distinct"].includes(m.agg)))
      notes.push(`${bad} non-numeric value(s) in ${c} were left out.`);
  }

  const totalRows = out.length;
  out = out.slice(0, plan.limit ?? 100);
  if (!plan.limit && totalRows > out.length) notes.push(`Showing the first ${out.length} of ${totalRows} results.`);

  let chart: ChartSpec | null = null;
  if (plan.operation === "aggregate" && plan.groupBy && plan.chart !== "none" && out.length > 1) {
    const xKey = header[0];
    const yKey = header[1];
    let type = plan.chart;
    if (type === "pie" && (out.length > 8 || out.some(r => Number(r[1]) < 0))) type = "bar";
    chart = { type, xKey, yKey, data: out.slice(0, 50).map(r => ({ [xKey]: r[0], [yKey]: r[1] })) };
  }

  return { table: { columns: header, rows: out, totalRows }, chart, notes, method };
}
