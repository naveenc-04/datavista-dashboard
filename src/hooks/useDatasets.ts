import { useState, useEffect } from "react";
import { Dataset } from "../types/dataset";

const LS_KEY = "datavista_datasets";

export function useDatasets() {
  const [datasets, setDatasets] = useState<Dataset[]>([]);
  const [currentDatasetId, setCurrentDatasetId] = useState<string | null>(null);

  useEffect(() => {
    const raw = localStorage.getItem(LS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Dataset[];
      setDatasets(parsed);
      if (parsed[0]) setCurrentDatasetId(parsed[0].id);
    }
  }, []);

  useEffect(() => {
    localStorage.setItem(LS_KEY, JSON.stringify(datasets));
  }, [datasets]);

  const addDataset = (ds: Dataset) => {
    setDatasets(prev => [...prev, ds]);
    setCurrentDatasetId(ds.id);
  };

  const removeDataset = (id: string) => {
    setDatasets(prev => prev.filter(d => d.id !== id));
    setCurrentDatasetId(prev => (prev === id ? null : prev));
  };

  const renameDataset = (id: string, name: string) => {
    setDatasets(prev => prev.map(d => (d.id === id ? { ...d, name } : d)));
  };

  const currentDataset = datasets.find(d => d.id === currentDatasetId) || null;

  return { datasets, currentDataset, currentDatasetId, setCurrentDatasetId, addDataset, removeDataset, renameDataset };
}