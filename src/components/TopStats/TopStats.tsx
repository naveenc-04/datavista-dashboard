// src/components/TopStats/TopStats.tsx
import React from "react";

type Props = {
  rowCount: number;
  columnCount: number;
  favoriteCount: number;
  activeFilterCount: number;
};

const StatCard: React.FC<{ label: string; value: string | number; accent?: "blue" | "green" }> = ({
  label,
  value,
  accent = "blue",
}) => {
  const accentClasses =
    accent === "green"
      ? "bg-emerald-50 text-emerald-700 border-emerald-100 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-900"
      : "bg-blue-50 text-blue-700 border-blue-100 dark:bg-blue-950/40 dark:text-blue-300 dark:border-blue-900";

  return (
    <div className={`flex flex-col rounded-xl border ${accentClasses} px-3 py-2 min-w-[120px]`}>
      <span className="text-[11px] font-medium opacity-80">{label}</span>
      <span className="text-base font-semibold leading-tight">{value}</span>
    </div>
  );
};

const TopStats: React.FC<Props> = ({ rowCount, columnCount, favoriteCount, activeFilterCount }) => {
  return (
    <div className="flex flex-wrap gap-3">
      <StatCard label="Rows" value={rowCount} accent="blue" />
      <StatCard label="Columns" value={columnCount} accent="blue" />
      <StatCard label="Favorites" value={favoriteCount} accent="green" />
      <StatCard label="Active filters" value={activeFilterCount} accent="green" />
    </div>
  );
};

export default TopStats;