// Column helpers used by both the browser and the Netlify function.
export type ColumnProfile = {
  name: string;
  type: "number" | "date" | "text";
  missing: number;
  distinct: number;
  examples: string[];
};

export const isBlank = (v: unknown) => v === null || v === undefined || String(v).trim() === "";

export function toNumber(v: unknown): number | null {
  if (typeof v === "number") return Number.isFinite(v) ? v : null;
  if (typeof v !== "string") return null;
  const s = v.trim().replace(/^[₹$€£]\s*/, "").replace(/,/g, "");
  if (!/^-?(\d+\.?\d*|\.\d+)(e[+-]?\d+)?$/i.test(s)) return null;
  return Number(s);
}

export const isDateText = (v: unknown) =>
  typeof v === "string" && /^\d{4}-\d{1,2}-\d{1,2}/.test(v.trim()) && !Number.isNaN(Date.parse(v));

export function profileColumns(rows: Record<string, unknown>[], columns: string[]): ColumnProfile[] {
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

export type ColumnStats = ColumnProfile & {
  missingPercent: number;
  min: number | string | null;
  max: number | string | null;
  average: number | null;
};

const round2 = (n: number) => Math.round(n * 100) / 100;

/** Per-column profile. Blank cells are never counted as zero. */
export function columnStats(rows: Record<string, unknown>[], columns: string[]): ColumnStats[] {
  return profileColumns(rows, columns).map(p => {
    const filled = rows.map(r => r[p.name]).filter(v => !isBlank(v));
    const base = { ...p, missingPercent: rows.length ? round2((p.missing / rows.length) * 100) : 0 };
    if (p.type === "number") {
      const nums = filled.map(toNumber).filter((n): n is number => n !== null);
      if (!nums.length) return { ...base, min: null, max: null, average: null };
      return {
        ...base,
        min: nums.reduce((a, b) => Math.min(a, b)),
        max: nums.reduce((a, b) => Math.max(a, b)),
        average: round2(nums.reduce((a, b) => a + b, 0) / nums.length),
      };
    }
    if (p.type === "date") {
      // ISO dates sort correctly as text.
      const dates = filled.map(v => String(v).trim()).sort();
      return { ...base, min: dates[0] ?? null, max: dates[dates.length - 1] ?? null, average: null };
    }
    return { ...base, min: null, max: null, average: null };
  });
}
