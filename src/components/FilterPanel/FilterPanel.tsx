import React, { useState } from "react";
import { Filter, SavedFilter, FilterOperator } from "../../types/dataset";

type Props = {
  columns: string[];
  filters: Filter[];
  addFilter: (f: Filter) => void;
  removeFilter: (id: string) => void;
  clearFilters: () => void;
  savedFilters: SavedFilter[];
  onSave: (name: string) => void;
  onLoad: (id: string) => void;
};

const operators: { label: string; value: FilterOperator }[] = [
  { label: "=", value: "eq" },
  { label: "≠", value: "ne" },
  { label: ">", value: "gt" },
  { label: "≥", value: "gte" },
  { label: "<", value: "lt" },
  { label: "≤", value: "lte" },
  { label: "contains", value: "contains" },
];

const FilterPanel: React.FC<Props> = ({
  columns,
  filters,
  addFilter,
  removeFilter,
  clearFilters,
  savedFilters,
  onSave,
  onLoad,
}) => {
  const [newColumn, setNewColumn] = useState("");
  const [newOp, setNewOp] = useState<FilterOperator>("eq");
  const [newValue, setNewValue] = useState("");
  const [saveName, setSaveName] = useState("");

  const handleAdd = () => {
    if (!newColumn || !newValue) return;
    addFilter({
      id: crypto.randomUUID(),
      column: newColumn,
      operator: newOp,
      value: newValue,
    });
    setNewValue("");
  };

  const handleSave = () => {
    if (!saveName.trim()) return;
    onSave(saveName.trim());
    setSaveName("");
  };

  return (
    <div className="bg-white dark:bg-slate-900 rounded-xl shadow-sm border border-slate-200 dark:border-slate-800 p-3 space-y-3">

      <div className="space-y-1 text-xs">
        {filters.map(f => (
          <div key={f.id} className="flex items-center justify-between gap-1">
            <span className="truncate">
              {f.column} {f.operator} {f.value}
            </span>
            <button className="text-red-500" onClick={() => removeFilter(f.id)}>
              ✕
            </button>
          </div>
        ))}
        {filters.length > 0 && (
          <button className="text-xs text-slate-600 underline" onClick={clearFilters}>
            Clear all
          </button>
        )}
      </div>

      <div className="border-t pt-2 space-y-2 text-xs">
        <div className="flex gap-1">
          <select
            className="border rounded px-1 py-0.5 flex-1 min-w-0"
            value={newColumn}
            onChange={e => setNewColumn(e.target.value)}
          >
            <option value="">Column</option>
            {columns.map(c => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <select
            className="border rounded px-1 py-0.5"
            value={newOp}
            onChange={e => setNewOp(e.target.value as FilterOperator)}
          >
            {operators.map(o => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </div>
        <input
          className="border rounded px-1 py-0.5 w-full"
          placeholder="Value"
          value={newValue}
          onChange={e => setNewValue(e.target.value)}
        />
        <button className="w-full border rounded py-0.5 text-xs" onClick={handleAdd}>
          Add filter
        </button>
      </div>

      <div className="border-t pt-2 space-y-2 text-xs">
        <div className="flex gap-1">
          <input
            className="border rounded px-1 py-0.5 flex-1 min-w-0"
            placeholder="Save filters as..."
            value={saveName}
            onChange={e => setSaveName(e.target.value)}
          />
          <button className="border rounded px-1 py-0.5 shrink-0" onClick={handleSave}>
            Save
          </button>
        </div>
        <select className="border rounded px-1 py-0.5 w-full" onChange={e => e.target.value && onLoad(e.target.value)}>
          <option value="">Load saved filter</option>
          {savedFilters.map(sf => (
            <option key={sf.id} value={sf.id}>
              {sf.name}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
};

export default FilterPanel;