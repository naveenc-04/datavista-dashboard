import { AskError, AskResponse, MAX_BODY_BYTES, MAX_ROWS, isPrivateColumn } from "../../shared/askTypes";

export async function askData(question: string, allColumns: string[], allRows: any[]): Promise<AskResponse> {
  if (allRows.length > MAX_ROWS) throw new Error(`Ask your data handles up to ${MAX_ROWS} rows. Filter the data first.`);
  // Private columns are removed here, so they never leave the browser.
  const columns = allColumns.filter(c => !isPrivateColumn(c));
  const rows = allRows.map(r => Object.fromEntries(columns.map(c => [c, r[c] ?? null])));
  const body = JSON.stringify({ question, columns, rows });
  if (new Blob([body]).size > MAX_BODY_BYTES) throw new Error("This dataset is too large to ask about. Filter it first.");

  let res: Response;
  try {
    res = await fetch("/api/ask", { method: "POST", headers: { "Content-Type": "application/json" }, body });
  } catch {
    throw new Error("Could not reach the server. Check your connection.");
  }
  const data = await res.json().catch(() => null);
  if (res.ok && data && typeof data.answer === "string") return data as AskResponse;

  const error = data as AskError | null;
  if (error?.error) {
    const wait = error.retryAfterSeconds ? ` Try again in about ${error.retryAfterSeconds} seconds.` : "";
    throw new Error(error.error + wait);
  }
  if (res.status === 429) throw new Error("Too many questions in a short time. Wait a minute and try again.");
  throw new Error("Ask your data is not available here. It needs the Netlify function to be running.");
}
