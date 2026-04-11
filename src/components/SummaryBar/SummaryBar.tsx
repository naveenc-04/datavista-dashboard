import React, { useMemo } from "react";

type Props = {
  rows: any[];
  numericColumns: string[];
};

type Stat = {
  min: number;
  max: number;
  avg: number;
  sum: number;
};

const SummaryBar: React.FC<Props> = ({ rows, numericColumns }) => {
  const stats = useMemo(() => {
    const result: Record<string, Stat> = {};
    if (!rows.length || !numericColumns.length) return result;

    numericColumns.forEach(col => {
      const values: number[] = [];
      rows.forEach(r => {
        const num = Number(r[col]);
        if (!Number.isNaN(num)) values.push(num);
      });
      if (!values.length) return;

      const sum = values.reduce((acc, v) => acc + v, 0);
      const min = Math.min(...values);
      const max = Math.max(...values);
      const avg = sum / values.length || 0;

      result[col] = { min, max, avg, sum };
    });

    return result;
  }, [rows, numericColumns]);

  const totalRows = rows.length;
  const entries = Object.entries(stats);

  return (
    <div className="bg-white dark:bg-slate-900 rounded-xl shadow-sm border border-slate-200 dark:border-slate-800 px-3 py-3 text-xs space-y-2">
      <div className="flex items-center justify-between">
        <span className="font-semibold text-slate-700 dark:text-slate-200">
          Dataset summary
        </span>
        <span className="text-[11px] text-slate-500 dark:text-slate-400">
          {totalRows} rows · {entries.length} numeric columns
        </span>
      </div>

      {entries.length === 0 ? (
        <p className="text-[11px] text-slate-500">
          No numeric columns detected in this dataset.
        </p>
      ) : (
        <div className="overflow-auto">
          <table className="min-w-full border-collapse text-[11px]">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-900">
                <th className="px-2 py-1 border border-slate-200 dark:border-slate-800 text-left font-semibold">
                  Column
                </th>
                <th className="px-2 py-1 border border-slate-200 dark:border-slate-800 text-right font-semibold">
                  Min
                </th>
                <th className="px-2 py-1 border border-slate-200 dark:border-slate-800 text-right font-semibold">
                  Max
                </th>
                <th className="px-2 py-1 border border-slate-200 dark:border-slate-800 text-right font-semibold">
                  Avg
                </th>
                <th className="px-2 py-1 border border-slate-200 dark:border-slate-800 text-right font-semibold">
                  Sum
                </th>
              </tr>
            </thead>
            <tbody>
              {entries.map(([col, s]) => (
                <tr key={col} className="odd:bg-white even:bg-slate-50/60 dark:odd:bg-slate-900 dark:even:bg-slate-900/60">
                  <td className="px-2 py-1 border border-slate-200 dark:border-slate-800">
                    {col}
                  </td>
                  <td className="px-2 py-1 border border-slate-200 dark:border-slate-800 text-right">
                    {s.min.toFixed(2)}
                  </td>
                  <td className="px-2 py-1 border border-slate-200 dark:border-slate-800 text-right">
                    {s.max.toFixed(2)}
                  </td>
                  <td className="px-2 py-1 border border-slate-200 dark:border-slate-800 text-right">
                    {s.avg.toFixed(2)}
                  </td>
                  <td className="px-2 py-1 border border-slate-200 dark:border-slate-800 text-right">
                    {s.sum.toFixed(2)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default SummaryBar;