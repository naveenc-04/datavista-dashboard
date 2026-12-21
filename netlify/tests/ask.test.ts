import test from "node:test";
import assert from "node:assert/strict";
import { createSampleDataset } from "../../src/data/sampleDataset";
import { runPlan, validatePlan } from "../lib/analysis";
import { handleAsk } from "../lib/handler";
import { geminiProvider } from "../lib/llm/gemini";
import { LlmError, LlmProvider } from "../lib/llm/types";

const { rows, columns } = createSampleDataset();
const plan = (p: object) => validatePlan({ operation: "aggregate", ...p }, columns)!;
const request = (body: object) =>
  new Request("https://app.test/api/ask", { method: "POST", body: JSON.stringify(body) });
const fake = (...replies: (string | Error)[]): LlmProvider & { prompts: string[] } => {
  const prompts: string[] = [];
  return {
    name: "fake",
    prompts,
    async generate({ prompt }) {
      prompts.push(prompt);
      const next = replies.shift()!;
      if (next instanceof Error) throw next;
      return next;
    },
  };
};

test("totals by group match an independent calculation", () => {
  const out = runPlan(plan({ groupBy: "region", metrics: [{ column: "revenue", agg: "sum" }] }), rows, columns);
  const expected: Record<string, number> = {};
  for (const r of rows) expected[r.region || "(blank)"] = (expected[r.region || "(blank)"] || 0) + r.revenue;
  assert.deepEqual(Object.fromEntries(out.table!.rows), expected);
});

test("blank values are left out of averages, not counted as zero", () => {
  const out = runPlan(plan({ metrics: [{ column: "rating", agg: "avg" }, { column: "rating", agg: "min" }] }), rows, columns);
  const rated = rows.map(r => r.rating).filter(v => v !== "") as number[];
  assert.equal(out.table!.rows[0][0], Math.round((rated.reduce((a, b) => a + b) / rated.length) * 100) / 100);
  assert.equal(out.table!.rows[0][1], 3);
  assert.ok(out.notes.some(n => n.includes("blank")));
});

test("month trends are in calendar order and top N is by value", () => {
  const trend = runPlan(plan({ groupBy: "month", metrics: [{ column: "units", agg: "sum" }], chart: "line" }), rows, columns);
  assert.deepEqual(trend.table!.rows.map(r => r[0]), ["Jan", "Feb", "Mar", "Apr", "May", "Jun"]);
  assert.equal(trend.chart!.type, "line");
  const top = runPlan(
    plan({ operation: "rows", columns: ["orderId"], sort: { by: "revenue", dir: "desc" }, limit: 3 }), rows, columns);
  assert.deepEqual(top.table!.rows.map(r => r[1]), rows.map(r => r.revenue).sort((a, b) => b - a).slice(0, 3));
});

test("a plan naming unknown columns or filters is rejected", () => {
  assert.equal(validatePlan({ operation: "aggregate", metrics: [{ column: "profit", agg: "sum" }] }, columns), null);
  assert.equal(validatePlan({ operation: "rows", filters: [{ column: "profit", op: "gt", value: 1 }] }, columns), null);
});

test("private columns never reach the model", async () => {
  const llm = fake(JSON.stringify({ operation: "overview" }), "ok");
  const res = await handleAsk(request({
    question: "summarise", columns: ["name", "email", "phone", "rawText"],
    rows: [{ name: "A", email: "secret@x.com", phone: "999999", rawText: "private resume" }],
  }), {}, llm);
  assert.equal(res.status, 200);
  assert.doesNotMatch(llm.prompts.join(), /secret@x|999999|private resume/);
});

test("results survive a failed explanation; quota and missing key are reported", async () => {
  const body = { question: "total units", columns, rows };
  const planText = JSON.stringify({ operation: "aggregate", metrics: [{ column: "units", agg: "sum" }] });
  const partial = await (await handleAsk(request(body), {}, fake(planText, new LlmError("quota", "q")))).json();
  assert.ok(partial.table.rows[0][0] > 0);
  const quota = await handleAsk(request(body), {}, fake(new LlmError("quota", "q", 30)));
  assert.equal(quota.status, 429);
  assert.equal((await quota.json()).retryAfterSeconds, 30);
  assert.equal((await handleAsk(request(body), {})).status, 503);
});

test("bad input is refused and the daily cap applies", async () => {
  assert.equal((await handleAsk(request({ question: "", columns, rows }), {}, fake())).status, 400);
  assert.equal((await handleAsk(request({ question: "q", columns, rows: Array(5001).fill({}) }), {}, fake())).status, 413);
  const capped = await handleAsk(request({ question: "q", columns, rows }), { ASK_DAILY_LIMIT: "1" }, fake());
  assert.equal((await capped.json()).code, "daily_limit");
});

test("Gemini 429 is read as a daily quota with a retry delay", async () => {
  const fetchImpl = async () =>
    new Response('{"quotaId":"RequestsPerDay","retryDelay": "41s"}', { status: 429 });
  await assert.rejects(geminiProvider("k", "m", fetchImpl as typeof fetch).generate({ system: "s", prompt: "p" }),
    (e: LlmError) => e.kind === "quota" && e.daily && e.retryAfterSeconds === 41);
});
