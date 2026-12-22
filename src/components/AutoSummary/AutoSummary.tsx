import React, { useEffect, useMemo, useState } from "react";
import { calculatedInsights, computeFacts } from "../../shared/facts";

type Props = { datasetId: string; columns: string[]; rows: Record<string, unknown>[] };
type Status = "loading" | "ai" | "calculated" | "limited";

const cacheKey = (id: string, rows: number, cols: number) => `datavista_summary_${id}_${rows}_${cols}`;

function readCache(key: string): string[] | null {
  try {
    const saved = JSON.parse(sessionStorage.getItem(key) || "null");
    return Array.isArray(saved) ? saved : null;
  } catch {
    return null;
  }
}

async function requestInsights(facts: unknown): Promise<{ insights?: string[]; error?: string }> {
  try {
    const res = await fetch("/api/summary", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ facts }),
    });
    const data = await res.json().catch(() => null);
    if (res.ok && Array.isArray(data?.insights)) return { insights: data.insights };
    return { error: data?.error || "" };
  } catch {
    return { error: "" };
  }
}

const AutoSummary: React.FC<Props> = ({ datasetId, columns, rows }) => {
  const facts = useMemo(() => computeFacts(rows, columns), [rows, columns]);
  const fallback = useMemo(() => calculatedInsights(facts), [facts]);
  const key = cacheKey(datasetId, rows.length, columns.length);
  const [attempt, setAttempt] = useState(0);
  const [insights, setInsights] = useState<string[] | null>(() => readCache(key));
  const [status, setStatus] = useState<Status>(() => (readCache(key) ? "ai" : "loading"));
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (!rows.length || (attempt === 0 && readCache(key))) return;
    let cancelled = false;
    setStatus("loading");
    requestInsights(facts).then(({ insights: got, error }) => {
      if (cancelled) return;
      if (got) {
        setInsights(got);
        setStatus("ai");
        try {
          sessionStorage.setItem(key, JSON.stringify(got));
        } catch {
          // Storage can be blocked; the summary still shows.
        }
      } else {
        setStatus("calculated");
        setMessage(error || "");
      }
    });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [attempt, key]);

  if (!rows.length) return null;
  const shown = status === "ai" && insights ? insights : fallback;

  return (
    <section
      aria-label="Auto summary"
      className="bg-white dark:bg-slate-900 rounded-xl shadow-sm border border-slate-200 dark:border-slate-800 p-3 space-y-2 text-xs"
    >
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-semibold text-slate-700 dark:text-slate-200">Auto summary</h2>
        <span className="text-[11px] text-slate-500">
          {status === "loading" ? "Writing insights…" : status === "ai" ? "Worded by Gemini from calculated facts" : "Calculated from your data"}
        </span>
      </div>
      <ul className="list-disc pl-5 space-y-1 text-sm">
        {shown.map(t => (
          <li key={t}>{t}</li>
        ))}
      </ul>
      {status === "calculated" && (
        <p className="text-[11px] text-slate-500">
          {message || "AI wording is not available right now."}{" "}
          <button type="button" className="underline" onClick={() => setAttempt(a => a + 1)}>
            Try again
          </button>
        </p>
      )}
    </section>
  );
};

export default AutoSummary;
