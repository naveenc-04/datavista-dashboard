// src/components/DataTable/DataTable.tsx
import React, { useMemo, useState } from "react";
import { FavoritesState } from "../../App";

type Props = {
  datasetId: string | null;
  columns: string[];
  rows: any[];
  favorites: FavoritesState;
  onToggleFavorite: (datasetId: string, rowIndex: number) => void;
};

const PAGE_SIZE_OPTIONS = [10, 25, 50];
const HIDDEN_COLUMNS_GLOBAL = ["rawText"];

const RESUME_HINT_COLUMNS = ["twelfthPercent", "skills", "projects", "experience", "education"];

function isResumeDataset(columns: string[]) {
  return RESUME_HINT_COLUMNS.some(c => columns.includes(c));
}

function getVisibleColumns(columns: string[]): string[] {
  const base = columns.filter(col => !HIDDEN_COLUMNS_GLOBAL.includes(col));

  if (!isResumeDataset(base)) {
    return base;
  }

  // For resume datasets, prefer a specific order and hide some fields
  const preferredOrder = [
    "name",
    "email",
    "phone",
    "city",
    "twelfthPercent",
    "skills",
    "projects",
    "hasExperience",
  ];

  const inPreferredOrder = preferredOrder.filter(col => base.includes(col));

  // Any extra columns (except id, education) can be appended at the end
  const extras = base.filter(
    col => !inPreferredOrder.includes(col) && col !== "id" && col !== "education"
  );

  return [...inPreferredOrder, ...extras];
}
const DataTable: React.FC<Props> = ({ datasetId, columns, rows, favorites, onToggleFavorite }) => {
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(25);
  const [sortColumn, setSortColumn] = useState<string | null>(null);
  const [sortDir, setSortDir] = useState<"asc" | "desc">("asc");
  const [duplicateIndexes, setDuplicateIndexes] = useState<Set<number>>(new Set());
  const visibleColumns = getVisibleColumns(columns);

  const sortedRows = useMemo(() => {
    if (!sortColumn) return rows;
    return [...rows].sort((a, b) => {
      const av = a[sortColumn];
      const bv = b[sortColumn];
      if (av == null || bv == null) return 0;
      if (av < bv) return sortDir === "asc" ? -1 : 1;
      if (av > bv) return sortDir === "asc" ? 1 : -1;
      return 0;
    });
  }, [rows, sortColumn, sortDir]);

  const pageCount = Math.ceil(sortedRows.length / pageSize) || 1;
  const currentPage = Math.min(page, pageCount - 1);

  const pageRows = sortedRows.slice(currentPage * pageSize, (currentPage + 1) * pageSize);

  const handleHeaderClick = (col: string) => {
    if (sortColumn === col) {
      setSortDir(prev => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortColumn(col);
      setSortDir("asc");
    }
  };

  const favSet = useMemo(
    () => new Set(datasetId ? favorites[datasetId] || [] : []),
    [favorites, datasetId]
  );
  const handleFindDuplicates = () => {
    const map = new Map<string, number[]>();

    rows.forEach((row, idx) => {
      const key = JSON.stringify(row);
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(idx);
    });

    const dupIdx = new Set<number>();
    map.forEach(indexes => {
      if (indexes.length > 1) {
        indexes.forEach(i => dupIdx.add(i));
      }
    });

    setDuplicateIndexes(dupIdx);
  };
  return (
    <div className="bg-white dark:bg-slate-900 rounded-xl shadow-sm border border-slate-200 dark:border-slate-800 overflow-hidden">
      <div className="border-b border-slate-200 dark:border-slate-800 px-3 py-2 flex items-center justify-between text-xs bg-slate-50 dark:bg-slate-900/70">
        <span>
          Showing {pageRows.length} of {rows.length} rows
        </span>
        <div className="flex items-center gap-2">
          <button
  className="px-2 py-0.5 rounded-md border border-yellow-400 text-[11px] text-yellow-700 bg-yellow-50 hover:bg-yellow-100 dark:bg-yellow-900/30 dark:text-yellow-300 dark:border-yellow-500"
  onClick={handleFindDuplicates}
>
  Find duplicates
</button>
          <span>Rows per page:</span>
          <select
            className="border border-slate-300 dark:border-slate-700 rounded-md px-2 py-0.5 bg-white dark:bg-slate-900"
            value={pageSize}
            onChange={e => {
              setPageSize(Number(e.target.value));
              setPage(0);
            }}
          >
            {PAGE_SIZE_OPTIONS.map(ps => (
              <option key={ps} value={ps}>
                {ps}
              </option>
            ))}
          </select>
          <button
            className="border border-slate-300 dark:border-slate-700 rounded-md px-2 py-0.5 disabled:opacity-40"
            disabled={currentPage === 0}
            onClick={() => setPage(p => Math.max(0, p - 1))}
          >
            {"<"}
          </button>
          <span>
            {currentPage + 1}/{pageCount}
          </span>
          <button
            className="border border-slate-300 dark:border-slate-700 rounded-md px-2 py-0.5 disabled:opacity-40"
            disabled={currentPage >= pageCount - 1}
            onClick={() => setPage(p => Math.min(pageCount - 1, p + 1))}
          >
            {">"}
          </button>
        </div>
      </div>

      <div className="overflow-auto">
        <table className="min-w-full text-xs">
          <thead className="bg-slate-100 dark:bg-slate-900">
  <tr>
    <th className="px-3 py-2 border border-slate-200 dark:border-slate-800 text-[12px] font-bold text-slate-700 dark:text-slate-100 uppercase tracking-wide">
      ★
    </th>
    {visibleColumns.map(col => (
      <th
        key={col}
        className="px-3 py-2 border border-slate-200 dark:border-slate-800 text-[12px] font-bold text-slate-800 dark:text-slate-50 cursor-pointer whitespace-nowrap uppercase tracking-wide"
        onClick={() => handleHeaderClick(col)}
      >
        {col}
        {sortColumn === col && (sortDir === "asc" ? " ▲" : " ▼")}
      </th>
    ))}
  </tr>
</thead>
         <tbody>
  {pageRows.map((row, idx) => {
    const globalIndex = currentPage * pageSize + idx;
    const isFav = datasetId ? favSet.has(globalIndex) : false;
    const isDuplicate = duplicateIndexes.has(globalIndex);

    return (
      <tr
        key={globalIndex}
        className={`text-xs ${
          idx % 2 === 0
            ? "bg-white dark:bg-slate-900"
            : "bg-slate-50/60 dark:bg-slate-900/60"
        } hover:bg-slate-100 dark:hover:bg-slate-800 ${
          isDuplicate ? "bg-yellow-100 dark:bg-yellow-900/40" : ""
        }`}
      >
        <td className="px-2 py-1 border border-slate-200 dark:border-slate-800 text-center">
          <div className="flex items-center justify-center gap-1">
            {datasetId && (
              <button
                onClick={() => onToggleFavorite(datasetId, globalIndex)}
                className={isFav ? "text-yellow-500" : "text-slate-300"}
              >
                ★
              </button>
            )}
            {isDuplicate && (
              <span className="inline-block px-1 py-[1px] text-[9px] rounded bg-yellow-500 text-white">
                DUP
              </span>
            )}
          </div>
        </td>
        {visibleColumns.map(col => {
          const value = row[col];
          const isMissing = value === null || value === undefined || value === "";
          return (
            <td
              key={col}
              className={`px-2 py-1 border border-slate-200 dark:border-slate-800 align-top text-[11px] whitespace-normal break-words ${
                isMissing ? "bg-red-50 dark:bg-red-900/40" : ""
              }`}
            >
              {isMissing ? "" : String(value)}
            </td>
          );
        })}
      </tr>
    );
  })}
  {pageRows.length === 0 && (
    <tr>
      <td
        colSpan={visibleColumns.length + 1}
        className="px-2 py-4 text-center text-slate-500"
      >
        No rows to display.
      </td>
    </tr>
  )}
</tbody> 
        </table>
      </div>
    </div>
  );
};

export default DataTable;