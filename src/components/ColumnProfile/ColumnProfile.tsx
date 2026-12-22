import React, { useMemo } from "react";
import { columnStats } from "../../shared/columns";

type Props = { rows: Record<string, unknown>[]; columns: string[] };

const cell = "px-2 py-1 border border-slate-200 dark:border-slate-800";
const show = (v: number | string | null) =>
  v === null ? "–" : typeof v === "number" ? v.toLocaleString("en-IN", { maximumFractionDigits: 2 }) : v;

const ColumnProfile: React.FC<Props> = ({ rows, columns }) => {
  const stats = useMemo(() => columnStats(rows, columns), [rows, columns]);

  return (
    <section
      aria-label="Column profile"
      className="bg-white dark:bg-slate-900 rounded-xl shadow-sm border border-slate-200 dark:border-slate-800 px-3 py-3 text-xs space-y-2"
    >
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-semibold text-slate-700 dark:text-slate-200">Column profile</h2>
        <span className="text-[11px] text-slate-500 dark:text-slate-400">
          {rows.length} rows · {columns.length} columns
        </span>
      </div>

      {!rows.length ? (
        <p className="text-[11px] text-slate-500">No rows to profile. Clear the filters or load a dataset.</p>
      ) : (
        <div className="overflow-auto">
          <table className="min-w-full border-collapse text-[11px]">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-900">
                <th className={`${cell} text-left font-semibold`}>Column</th>
                <th className={`${cell} text-left font-semibold`}>Type</th>
                <th className={`${cell} text-right font-semibold`}>Missing</th>
                <th className={`${cell} text-right font-semibold`}>Distinct</th>
                <th className={`${cell} text-right font-semibold`}>Min</th>
                <th className={`${cell} text-right font-semibold`}>Max</th>
                <th className={`${cell} text-right font-semibold`}>Average</th>
              </tr>
            </thead>
            <tbody>
              {stats.map(s => (
                <tr key={s.name}>
                  <td className={`${cell} font-medium`}>{s.name}</td>
                  <td className={cell}>{s.type}</td>
                  <td className={`${cell} text-right ${s.missing ? "text-amber-700 dark:text-amber-400" : ""}`}>
                    {s.missing ? `${s.missing} (${s.missingPercent}%)` : "0"}
                  </td>
                  <td className={`${cell} text-right`}>{s.distinct}</td>
                  <td className={`${cell} text-right`}>{show(s.min)}</td>
                  <td className={`${cell} text-right`}>{show(s.max)}</td>
                  <td className={`${cell} text-right`}>{show(s.average)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
};

export default ColumnProfile;
