import { useEffect, useState } from "react";
import { Filter, SavedFilter } from "../types/dataset";

const LS_KEY = "datavista_saved_filters";

type DatasetFilters = Record<string, Filter[]>; // datasetId -> filters[]

export function useFilters(datasetId: string | null) {
  const [allFilters, setAllFilters] = useState<DatasetFilters>({});
  const [savedFilters, setSavedFilters] = useState<SavedFilter[]>([]);

  // Load saved filters (named filters) from localStorage
  useEffect(() => {
    const raw = localStorage.getItem(LS_KEY);
    if (raw) setSavedFilters(JSON.parse(raw) as SavedFilter[]);
  }, []);

  useEffect(() => {
    localStorage.setItem(LS_KEY, JSON.stringify(savedFilters));
  }, [savedFilters]);

  const currentFilters: Filter[] = datasetId ? allFilters[datasetId] || [] : [];

  const setFiltersForCurrent = (updater: (prev: Filter[]) => Filter[]) => {
    if (!datasetId) return;
    setAllFilters(prev => ({
      ...prev,
      [datasetId]: updater(prev[datasetId] || []),
    }));
  };

  const addFilter = (f: Filter) => {
    setFiltersForCurrent(prev => [...prev, f]);
  };

  const removeFilter = (id: string) => {
    setFiltersForCurrent(prev => prev.filter(f => f.id !== id));
  };

  const clearFilters = () => {
    if (!datasetId) return;
    setAllFilters(prev => {
      const copy = { ...prev };
      delete copy[datasetId];
      return copy;
    });
  };

  const saveCurrentFilters = (name: string) => {
    if (!datasetId) return;
    const filters = currentFilters;
    const saved: SavedFilter = {
      id: crypto.randomUUID(),
      name,
      datasetId,
      filters,
    };
    setSavedFilters(prev => [...prev, saved]);
  };

  const loadSavedFilter = (id: string) => {
    const found = savedFilters.find(sf => sf.id === id);
    if (found && datasetId && found.datasetId === datasetId) {
      setAllFilters(prev => ({
        ...prev,
        [datasetId]: found.filters,
      }));
    }
  };

  const datasetSavedFilters = datasetId
    ? savedFilters.filter(sf => sf.datasetId === datasetId)
    : [];

  return {
    filters: currentFilters,
    addFilter,
    removeFilter,
    clearFilters,
    saveCurrentFilters,
    loadSavedFilter,
    datasetSavedFilters,
  };
}