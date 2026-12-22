import test from "node:test";
import assert from "node:assert/strict";
import { createSampleDataset } from "../../src/data/sampleDataset";
import { calculatedInsights, computeFacts } from "../../src/shared/facts";
import { handleSummary, verifyInsights } from "../lib/summary";
import { LlmError, LlmProvider } from "../lib/llm/types";

const { rows, columns } = createSampleDataset();
const facts = computeFacts(rows, columns);
const post = (body: object) => new Request("https://app.test/api/summary", { method: "POST", body: JSON.stringify(body) });
const llm = (reply: string | Error): LlmProvider => ({
  name: "fake",
  async generate() {
    if (reply instanceof Error) throw reply;
    return reply;
  },
});

test("facts match the sample data", () => {
  assert.equal(facts.rows, 62);
  assert.equal(facts.repeatedRows, 2);
  assert.deepEqual(facts.missing.map(m => [m.column, m.count]), [["rating", 3], ["region", 2]]);
  const rating = facts.numeric.find(n => n.column === "rating")!;
  assert.equal(rating.min, 3);
  const revenue = facts.numeric.find(n => n.column === "revenue")!;
  assert.equal(revenue.total, rows.reduce((a, r) => a + (r.revenue as number), 0));
  assert.ok(!facts.numeric.some(n => n.column === "orderId"), "IDs are not measurements");
  assert.deepEqual(facts.numeric.map(n => n.column), ["units", "revenue", "rating"]);
  assert.ok(!facts.categories.some(c => c.column === "orderId"));
  assert.ok(calculatedInsights(facts).length >= 3);
});

test("private columns and ID-like columns stay out of the facts", () => {
  const people = Array.from({ length: 30 }, (_, i) => ({ name: `Person ${i}`, email: `p${i}@x.com`, city: i % 2 ? "Pune" : "Mumbai" }));
  const f = computeFacts(people, ["name", "email", "city"]);
  assert.equal(JSON.stringify(f).includes("@x.com"), false);
  assert.equal(JSON.stringify(f).includes("Person"), false);
  assert.equal(f.categories[0].column, "city");
});

test("insights with numbers that are not in the facts are dropped", () => {
  const json = JSON.stringify(facts);
  const kept = verifyInsights(["The data has 62 rows.", "Revenue is up 45% on last year.", "2 rows are repeats."], json);
  assert.deepEqual(kept, ["The data has 62 rows.", "2 rows are repeats."]);
  assert.deepEqual(verifyInsights("not a list", json), []);
});

test("summary endpoint returns verified insights and maps errors", async () => {
  const good = JSON.stringify({ insights: ["There are 62 rows in total.", "rating has 3 blank values.", "Made up: 12345 sales."] });
  const ok = await handleSummary(post({ facts }), {}, llm(good));
  assert.equal(ok.status, 200);
  assert.equal((await ok.json()).insights.length, 2);
  assert.equal((await handleSummary(post({ facts }), {}, llm("not json"))).status, 502);
  assert.equal((await handleSummary(post({ facts }), {}, llm(new LlmError("quota", "q", 20)))).status, 429);
  assert.equal((await handleSummary(post({ nothing: 1 }), {}, llm(good))).status, 400);
  assert.equal((await handleSummary(post({ facts }), {})).status, 503);
});
