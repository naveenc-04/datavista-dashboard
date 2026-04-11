// src/utils/columnTypes.ts

export type ColumnType = "numeric" | "text";

export function detectColumnTypes(rows: any[], sampleSize: number = 50): Record<string, ColumnType> {
  const types: Record<string, ColumnType> = {};
  if (!rows.length) return types;

  const sample = rows.slice(0, sampleSize);

  const columns = Object.keys(sample[0]);

  columns.forEach(col => {
    let numericCount = 0;
    let totalCount = 0;

    for (const row of sample) {
      const value = row[col];
      if (value === null || value === undefined || value === "") continue;
      totalCount += 1;
      const num = Number(value);
      if (!Number.isNaN(num)) numericCount += 1;
    }

    if (totalCount === 0) {
      types[col] = "text";
    } else {
      const ratio = numericCount / totalCount;
      types[col] = ratio >= 0.7 ? "numeric" : "text";
    }
  });

  return types;
}