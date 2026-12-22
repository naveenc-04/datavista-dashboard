// Types and limits shared by the browser and the Netlify function.
export const MAX_QUESTION_LENGTH = 300;
export const MAX_ROWS = 5000;
export const MAX_COLUMNS = 60;
export const MAX_BODY_BYTES = 4 * 1024 * 1024;

export type Cell = string | number | boolean | null;
export type AskRequest = { question: string; columns: string[]; rows: Record<string, unknown>[] };

export type ResultTable = { columns: string[]; rows: Cell[][]; totalRows: number };
export type ChartSpec = {
  type: "bar" | "line" | "pie";
  xKey: string;
  yKey: string;
  data: Record<string, Cell>[];
};
export type AskResponse = {
  answer: string;
  table: ResultTable | null;
  chart: ChartSpec | null;
  notes: string[];
  method: string;
};
export type AskError = { error: string; code: string; retryAfterSeconds?: number };

// Columns that hold contact details or full documents. They are never sent anywhere.
const PRIVATE_COLUMN = /(e-?mail|phone|mobile|contact|address|rawtext|password|aadhaar|passport)/i;
export const isPrivateColumn = (name: string) => PRIVATE_COLUMN.test(name);

export type SummaryResponse = { insights: string[]; source: "ai" };
