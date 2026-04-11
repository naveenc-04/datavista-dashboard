import React, { useState } from "react";
import Papa from "papaparse";
import * as XLSX from "xlsx";

type Props = {
  rows: any[];
};

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

const ExportPanel: React.FC<Props> = ({ rows }) => {
  const [format, setFormat] = useState<"csv" | "xlsx">("csv");

  const handleExport = () => {
    if (!rows.length) return;
    if (format === "csv") {
      const csv = Papa.unparse(rows);
      downloadBlob(new Blob([csv], { type: "text/csv;charset=utf-8;" }), "datavista_export.csv");
    } else {
      const ws = XLSX.utils.json_to_sheet(rows);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, "Sheet1");
      XLSX.writeFile(wb, "datavista_export.xlsx");
    }
  };

  return (
    <div className="bg-white rounded shadow px-3 py-2 flex items-center justify-between text-xs">
      <span>Export current view</span>
      <div className="flex items-center gap-2">
        <select className="border border-slate-300 dark:border-slate-700 rounded-md px-2 py-0.5 text-xs bg-white dark:bg-slate-900" >
          <option value="csv">CSV</option>
          <option value="xlsx">Excel</option>
        </select>
        <button
  className="px-3 py-1 text-xs rounded-md bg-emerald-600 text-white hover:bg-emerald-700 dark:bg-emerald-500 dark:hover:bg-emerald-600"
  onClick={handleExport}
>
  Export
</button>
      </div>
    </div>
  );
};

export default ExportPanel;