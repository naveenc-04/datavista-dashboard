import React from "react";
import Papa, { ParseResult } from "papaparse";
import * as XLSX from "xlsx";
import { Dataset, Row } from "../../types/dataset";
import ResumeUploader from "../ResumeUploader/ResumeUploader";
import { createSampleDataset, SAMPLE_DATASET_ID } from "../../data/sampleDataset";

type Props = {
  datasets: Dataset[];
  currentDatasetId: string | null;
  onSelect: (id: string | null) => void;
  onAdd: (ds: Dataset) => void;
  onRemove: (id: string) => void;
  onRename: (id: string, name: string) => void;
};

const DatasetManager: React.FC<Props> = ({
  datasets,
  currentDatasetId,
  onSelect,
  onAdd,
  onRemove,
  onRename,
}) => {
  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const name = file.name.replace(/\.(csv|xlsx?|xls)$/i, "");

    if (file.name.endsWith(".csv")) {
      Papa.parse<Row>(file, {
        header: true,
        skipEmptyLines: true,
        complete(result: ParseResult<Row>) {
          const rows = result.data;
          const columns = rows[0] ? Object.keys(rows[0]) : [];
          const dataset: Dataset = {
            id: crypto.randomUUID(),
            name,
            rows,
            columns,
          };
          onAdd(dataset);
        },
      });
    } else {
      const reader = new FileReader();
      reader.onload = evt => {
        const data = evt.target?.result;
        const wb = XLSX.read(data as string | ArrayBuffer, { type: "binary" });
        const wsName = wb.SheetNames[0];
        const ws = wb.Sheets[wsName];
        const rows = XLSX.utils.sheet_to_json<Row>(ws);
        const columns = rows[0] ? Object.keys(rows[0]) : [];
        const dataset: Dataset = {
          id: crypto.randomUUID(),
          name,
          rows,
          columns,
        };
        onAdd(dataset);
      };
      reader.readAsBinaryString(file);
    }

    e.target.value = "";
  };

  const handleSample = () => {
    if (datasets.some(ds => ds.id === SAMPLE_DATASET_ID)) {
      onSelect(SAMPLE_DATASET_ID);
      return;
    }
    onAdd(createSampleDataset());
  };

    return (
    <div className="bg-white dark:bg-slate-900 rounded-xl shadow-sm border border-slate-200 dark:border-slate-800 p-3 space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="text-xs font-semibold text-slate-700 dark:text-slate-200">
          Datasets
        </h2>
        <label className="text-xs px-2 py-1 rounded-md cursor-pointer bg-blue-600 text-white hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-600">
  Upload CSV/Excel
  <input
    type="file"
    accept=".csv,.xlsx,.xls"
    className="hidden"
    onChange={handleFile}
  />
</label>
      </div>

      <button
        type="button"
        className="w-full text-xs px-2 py-1 rounded-md border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"
        onClick={handleSample}
      >
        Try sample dataset
      </button>

      <ul className="space-y-1 max-h-60 overflow-y-auto text-xs">
        {datasets.map(ds => (
          <li
  key={ds.id}
  className={`flex items-center justify-between px-2 py-1 rounded-md cursor-pointer border ${
    ds.id === currentDatasetId
      ? "bg-blue-50 border-blue-400 text-blue-800 dark:bg-blue-950/40 dark:border-blue-500 dark:text-blue-200"
      : "border-transparent hover:bg-slate-50 dark:hover:bg-slate-800"
  }`}
  onClick={() => onSelect(ds.id)}
>
            <input
              className="flex-1 bg-transparent mr-2 outline-none"
              value={ds.name}
              onClick={e => e.stopPropagation()}
              onChange={e => onRename(ds.id, e.target.value)}
            />
            <button
              className="text-[10px] text-red-500"
              onClick={e => {
                e.stopPropagation();
                onRemove(ds.id);
              }}
            >
              ✕
            </button>
          </li>
        ))}
      </ul>

      {datasets.length === 0 && (
        <p className="text-xs text-slate-500">
          Upload a CSV / Excel file or PDF resumes to start analyzing data.
        </p>
      )}

      <ResumeUploader onAddDataset={onAdd} />
    </div>
  );
};

export default DatasetManager;