import React, { useState } from "react";
import { AskResponse, MAX_QUESTION_LENGTH } from "../../shared/askTypes";
import ResultChart from "../ResultChart/ResultChart";
import { askData } from "./askApi";

type Props = { columns: string[]; rows: any[] };

const DAILY_LIMIT = 30;
const USAGE_KEY = "datavista_ask_usage";

// A per-browser allowance. It is a courtesy limit; the server enforces its own.
function readUsage(): number {
  try {
    const saved = JSON.parse(localStorage.getItem(USAGE_KEY) || "{}");
    return saved.day === new Date().toDateString() ? Number(saved.count) || 0 : 0;
  } catch {
    return 0;
  }
}

function saveUsage(count: number) {
  try {
    localStorage.setItem(USAGE_KEY, JSON.stringify({ day: new Date().toDateString(), count }));
  } catch {
    // Storage can be full or blocked; the server limits still apply.
  }
}

const EXAMPLES = ["Summarise this dataset", "What are the top 5 rows by value?", "Compare totals across categories"];

const show = (v: unknown) => (v === null ? "" : typeof v === "number" ? v.toLocaleString("en-IN") : String(v));

const AskData: React.FC<Props> = ({ columns, rows }) => {
  const [question, setQuestion] = useState("");
  const [result, setResult] = useState<(AskResponse & { asked: string; rowCount: number }) | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [usage, setUsage] = useState(readUsage);
  const left = Math.max(0, DAILY_LIMIT - usage);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const asked = question.trim();
    if (!asked || loading || !left || !rows.length) return;
    setLoading(true);
    setError("");
    setResult(null);
    try {
      const response = await askData(asked, columns, rows);
      setResult({ ...response, asked, rowCount: rows.length });
      const count = readUsage() + 1;
      saveUsage(count);
      setUsage(count);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="bg-white dark:bg-slate-900 rounded-xl shadow-sm border border-slate-200 dark:border-slate-800 p-3 space-y-3 text-xs">
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-semibold text-slate-700 dark:text-slate-200">Ask your data</h2>
        <span className="text-[11px] text-slate-500">
          Using {rows.length} rows · {left} questions left today
        </span>
      </div>

      <form onSubmit={submit} className="flex gap-2">
        <input
          aria-label="Question about your data"
          value={question}
          maxLength={MAX_QUESTION_LENGTH}
          onChange={e => setQuestion(e.target.value)}
          placeholder="e.g. average revenue by region"
          className="min-w-0 flex-1 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1.5 focus:outline-none focus:ring-2 focus:ring-emerald-500/60"
        />
        <button
          type="submit"
          disabled={loading || !question.trim() || !left || !rows.length}
          className="rounded-md bg-emerald-600 px-3 py-1.5 text-white hover:bg-emerald-700 disabled:opacity-40"
        >
          {loading ? "Thinking…" : "Ask"}
        </button>
      </form>

      {!result && !error && !loading && (
        <div className="flex flex-wrap gap-1">
          {EXAMPLES.map(x => (
            <button
              key={x}
              type="button"
              onClick={() => setQuestion(x)}
              className="rounded-full border border-slate-300 dark:border-slate-700 px-2 py-0.5 hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              {x}
            </button>
          ))}
        </div>
      )}

      <p className="text-[11px] text-slate-500">
        Questions, column names, some category values and calculated results are sent to Google Gemini, whose free tier
        may use them to improve its products. Do not use confidential data. Email, phone, address and resume text columns
        are not sent.
      </p>

      {loading && <p role="status" className="text-slate-500">Analysing your data…</p>}
      {error && <p role="alert" className="text-red-600 dark:text-red-400">{error}</p>}

      {result && (
        <div className="space-y-2" aria-live="polite">
          <p className="text-[11px] text-slate-500">
            “{result.asked}”
            {result.rowCount !== rows.length && " (the data view has changed since this answer)"}
          </p>
          <p className="text-sm">{result.answer}</p>
          {result.chart && (
            <div className="h-64">
              <ResultChart
                type={result.chart.type}
                data={result.chart.data}
                xKey={result.chart.xKey}
                yKey={result.chart.yKey}
              />
            </div>
          )}
          {result.table && (
            <div className="max-h-60 overflow-auto">
              <table className="min-w-full border-collapse text-[11px]">
                <thead>
                  <tr>
                    {result.table.columns.map(c => (
                      <th key={c} className="border border-slate-200 dark:border-slate-800 px-2 py-1 text-left">{c}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {result.table.rows.map((row, i) => (
                    <tr key={i}>
                      {row.map((v, j) => (
                        <td key={j} className="border border-slate-200 dark:border-slate-800 px-2 py-1">{show(v)}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {result.method && <p className="text-[11px] text-slate-500">Calculated: {result.method}</p>}
          {result.notes.map(n => (
            <p key={n} className="text-[11px] text-amber-700 dark:text-amber-400">{n}</p>
          ))}
        </div>
      )}
    </section>
  );
};

export default AskData;
