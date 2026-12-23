import Papa from "papaparse";
import * as XLSX from "xlsx";
import { Row } from "../types/dataset";

export const MAX_FILE_BYTES = 10 * 1024 * 1024;

export type ParsedFile = { name: string; columns: string[]; rows: Row[] };

const EXTENSION = /\.(csv|xlsx|xls)$/i;

/** Reads a CSV or Excel file. Every failure is thrown as an Error with a message safe to show the user. */
export async function readDatasetFile(file: File): Promise<ParsedFile> {
  const match = file.name.match(EXTENSION);
  if (!match) throw new Error(`"${file.name}" is not supported. Upload a CSV, XLSX or XLS file.`);
  if (file.size === 0) throw new Error(`"${file.name}" is empty.`);
  if (file.size > MAX_FILE_BYTES)
    throw new Error(`"${file.name}" is larger than ${MAX_FILE_BYTES / 1024 / 1024} MB. Try a smaller file.`);

  const name = file.name.replace(EXTENSION, "");
  const { columns, rows } = match[1].toLowerCase() === "csv" ? await readCsv(file) : await readSheet(file);

  if (!columns.length) throw new Error(`"${file.name}" has no column headers in its first row.`);
  if (!rows.length) throw new Error(`"${file.name}" has column headers but no data rows.`);
  return { name, columns, rows };
}

function readCsv(file: File): Promise<{ columns: string[]; rows: Row[] }> {
  return new Promise((resolve, reject) => {
    Papa.parse<Row>(file, {
      header: true,
      skipEmptyLines: true,
      complete: result => resolve({ columns: result.meta.fields ?? [], rows: result.data }),
      error: () => reject(new Error(`Could not read "${file.name}" as a CSV file.`)),
    });
  });
}

function readSheet(file: File): Promise<{ columns: string[]; rows: Row[] }> {
  return new Promise((resolve, reject) => {
    const fail = () =>
      reject(new Error(`Could not read "${file.name}". It may be damaged or password-protected.`));
    const reader = new FileReader();
    reader.onerror = fail;
    reader.onload = () => {
      try {
        const book = XLSX.read(reader.result as ArrayBuffer, { type: "array" });
        const sheet = book.Sheets[book.SheetNames[0]];
        // defval keeps a column even when its first cell is blank.
        const rows = XLSX.utils.sheet_to_json<Row>(sheet, { defval: "" });
        resolve({ columns: rows[0] ? Object.keys(rows[0]) : [], rows });
      } catch {
        fail();
      }
    };
    reader.readAsArrayBuffer(file);
  });
}
