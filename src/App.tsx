import React, { useMemo, useState } from "react";
import { useDatasets } from "./hooks/useDatasets";
import { useFilters } from "./hooks/useFilters";
import DatasetManager from "./components/DatasetManager/DatasetManager";
import DataTable from "./components/DataTable/DataTable";
import FilterPanel from "./components/FilterPanel/FilterPanel";
import ChartPanel from "./components/ChartPanel/ChartPanel";
import ColumnProfile from "./components/ColumnProfile/ColumnProfile";
import { createSampleDataset } from "./data/sampleDataset";
import ExportPanel from "./components/ExportPanel/ExportPanel";
import FavoritesToggle from "./components/FavoritesToggle/FavoritesToggle";
import TopStats from "./components/TopStats/TopStats";
import AskData from "./components/AskData/AskData";
import AutoSummary from "./components/AutoSummary/AutoSummary";
import { Filter } from "./types/dataset";
import "./index.css";

export type FavoritesState = Record<string, number[]>;

function applyFilters(rows: any[], filters: Filter[]): any[] {
  return rows.filter(row =>
    filters.every(f => {
      const value = row[f.column];
      const filterVal = f.value;
      if (value == null) return false;
      const numVal = Number(value);
      const numFilter = Number(filterVal);

      switch (f.operator) {
        case "gt":
          return numVal > numFilter;
        case "gte":
          return numVal >= numFilter;
        case "lt":
          return numVal < numFilter;
        case "lte":
          return numVal <= numFilter;
        case "eq":
          return String(value) === filterVal;
        case "ne":
          return String(value) !== filterVal;
        case "contains":
          return String(value).toLowerCase().includes(filterVal.toLowerCase());
        default:
          return true;
      }
    })
  );
}

function App() {
  const {
    datasets,
    currentDataset,
    currentDatasetId,
    setCurrentDatasetId,
    addDataset,
    removeDataset,
    renameDataset,
  } = useDatasets();

  const {
    filters,
    addFilter,
    removeFilter,
    clearFilters,
    saveCurrentFilters,
    loadSavedFilter,
    datasetSavedFilters,
  } = useFilters(currentDatasetId);

  const [globalSearch, setGlobalSearch] = useState("");
  const [favorites, setFavorites] = useState<FavoritesState>({});
  const [showFavoritesOnly, setShowFavoritesOnly] = useState(false);
    const baseRows = useMemo(
  () => currentDataset?.rows || [],
  [currentDataset]
);

  const filteredRows = useMemo(() => {
    let rows = applyFilters(baseRows, filters);
    if (globalSearch.trim()) {
      const q = globalSearch.toLowerCase();
      rows = rows.filter(r =>
        Object.values(r)
          .join(" ")
          .toLowerCase()
          .includes(q)
      );
    }
    if (showFavoritesOnly && currentDatasetId) {
      const favIdx = new Set(favorites[currentDatasetId] || []);
      rows = rows.filter((_, idx) => favIdx.has(idx));
    }
    return rows;
  }, [baseRows, filters, globalSearch, showFavoritesOnly, favorites, currentDatasetId]);

  const columnCount = currentDataset?.columns.length ?? 0; 
  const activeFilterCount = filters.length;
  const favoriteCount = currentDatasetId ? favorites[currentDatasetId]?.length || 0 : 0;

  const toggleFavorite = (datasetId: string, rowIndex: number) => {
    setFavorites(prev => {
      const arr = prev[datasetId] || [];
      const exists = arr.includes(rowIndex);
      return {
        ...prev,
        [datasetId]: exists ? arr.filter(i => i !== rowIndex) : [...arr, rowIndex],
      };
    });
  };

  const handleDarkToggle = () => {
    document.documentElement.classList.toggle("dark");
  };

  return (
    <div className="min-h-screen bg-slate-100 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      {/* Top nav */}
      <header className="border-b border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-slate-900/80 backdrop-blur px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-3">
          <div className="h-8 w-8 rounded-lg bg-emerald-500 flex items-center justify-center text-white font-bold text-sm">
            DV
          </div>
          <div>
            <h1 className="text-lg font-semibold tracking-tight">DataVista</h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Smart dataset analysis &amp; visualization dashboard
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3 text-xs">
          <span className="hidden sm:inline text-slate-500 dark:text-slate-400">
            Current dataset: {currentDataset?.name || "None"}
          </span>
          <button
            onClick={handleDarkToggle}
            className="inline-flex items-center gap-1 rounded-full border border-slate-300 dark:border-slate-700 px-2 py-1 text-xs hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <span>Dark mode</span>
          </button>
        </div>
      </header>

      {/* Main layout: sidebar + content */}
      <div className="flex flex-col lg:flex-row">
        {/* Sidebar: below the content on small screens */}
        <aside className="order-2 lg:order-1 w-full lg:w-72 shrink-0 border-t lg:border-t-0 lg:border-r border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-950/80 lg:min-h-[calc(100vh-3rem)] p-3 space-y-3">
          {/* Dataset section */}
          <div className="bg-white dark:bg-slate-900 rounded-xl shadow-sm border border-slate-200 dark:border-slate-800 p-3 space-y-2">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-semibold text-slate-700 dark:text-slate-200">Dataset</h2>
              <span className="text-[11px] text-slate-400 dark:text-slate-500">
                {datasets.length} loaded
              </span>
            </div>
            <DatasetManager
              datasets={datasets}
              currentDatasetId={currentDatasetId}
              onSelect={setCurrentDatasetId}
              onAdd={addDataset}
              onRemove={removeDataset}
              onRename={renameDataset}
            />
          </div>

          {/* Filters section */}
          <div className="bg-white dark:bg-slate-900 rounded-xl shadow-sm border border-slate-200 dark:border-slate-800 p-3 space-y-2">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-semibold text-slate-700 dark:text-slate-200">Filters</h2>
              <span className="text-[11px] text-slate-400 dark:text-slate-500">
                {filters.length} active
              </span>
            </div>
            <FilterPanel
              columns={currentDataset?.columns || []}
              filters={filters}
              addFilter={addFilter}
              removeFilter={removeFilter}
              clearFilters={clearFilters}
              savedFilters={datasetSavedFilters}
              onSave={saveCurrentFilters}
              onLoad={loadSavedFilter}
            />
          </div>
        </aside>

        {/* Content area */}
        <main className="order-1 lg:order-2 flex-1 min-w-0 p-3 sm:p-4 space-y-4">
          {!currentDataset ? (
            <div className="bg-white dark:bg-slate-900 rounded-xl shadow-sm border border-slate-200 dark:border-slate-800 p-6 text-center space-y-3">
              <h2 className="text-base font-semibold">Welcome to DataVista</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
                Load a dataset to profile its columns, chart it, and ask questions in plain English. Upload a CSV or
                Excel file from the Dataset panel, or start with some example data.
              </p>
              <button
                type="button"
                onClick={() => addDataset(createSampleDataset())}
                className="text-xs px-3 py-1.5 rounded-md bg-emerald-600 text-white hover:bg-emerald-700"
              >
                Explore with sample data
              </button>
            </div>
          ) : (
            <>
          {/* Top controls row */}
          <div className="flex flex-col md:flex-row gap-3 md:items-center md:justify-between">
            <div className="flex-1 flex items-center gap-2">
              <div className="relative flex-1">
                <span className="pointer-events-none absolute left-2 top-1.5 text-slate-400">🔍</span>
                <input
                  value={globalSearch}
                  onChange={e => setGlobalSearch(e.target.value)}
                  placeholder="Global search across all columns..."
                  className="w-full pl-7 pr-3 py-1.5 text-xs rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/60"
                />
              </div>
              <FavoritesToggle value={showFavoritesOnly} onChange={setShowFavoritesOnly} />
            </div>
          </div>

          {/* Top stats cards */}
          <div className="bg-white dark:bg-slate-900 rounded-xl shadow-sm border border-slate-200 dark:border-slate-800 p-3">
            <TopStats
              rowCount={filteredRows.length}
              columnCount={columnCount}
              favoriteCount={favoriteCount}
              activeFilterCount={activeFilterCount}
            />
          </div>

          {currentDataset && (
            <AutoSummary
              key={`summary-${currentDataset.id}`}
              datasetId={currentDataset.id}
              columns={currentDataset.columns}
              rows={currentDataset.rows}
            />
          )}

          {currentDataset && (
            <AskData key={`ask-${currentDataset.id}`} columns={currentDataset.columns} rows={filteredRows} />
          )}

          <ColumnProfile rows={filteredRows} columns={currentDataset?.columns || []} />

          <ChartPanel columns={currentDataset?.columns || []} rows={filteredRows} />

          {/* Table and export */}
          <div className="space-y-3">
            <DataTable
              datasetId={currentDatasetId}
              columns={currentDataset?.columns || []}
              rows={filteredRows}
              favorites={favorites}
              onToggleFavorite={toggleFavorite}
            />
            <ExportPanel rows={filteredRows} />
          </div>
            </>
          )}
        </main>
      </div>
    </div>
  );
}

export default App;