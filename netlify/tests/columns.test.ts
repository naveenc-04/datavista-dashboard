import test from "node:test";
import assert from "node:assert/strict";
import { createSampleDataset } from "../../src/data/sampleDataset";
import { columnStats } from "../../src/shared/columns";

const by = (rows: Record<string, unknown>[], cols: string[]) =>
  Object.fromEntries(columnStats(rows, cols).map(s => [s.name, s]));

test("blank cells are not counted as zero", () => {
  const { rows, columns } = createSampleDataset();
  const s = by(rows, columns);
  assert.equal(s.rating.missing, 3);
  assert.equal(s.rating.min, 3);
  const rated = rows.map(r => r.rating).filter(v => v !== "") as number[];
  assert.equal(s.rating.average, Math.round((rated.reduce((a, b) => a + b) / rated.length) * 100) / 100);
  assert.equal(s.region.missing, 2);
  assert.equal(s.region.type, "text");
  assert.equal(s.region.distinct, 4);
});

test("text-formatted numbers, dates and empty columns are profiled", () => {
  const rows = [
    { price: "₹1,200", day: "2026-03-02", note: "" },
    { price: "800", day: "2026-01-15", note: "" },
    { price: "n/a", day: "2026-02-01", note: "" },
  ];
  const s = by(rows, ["price", "day", "note"]);
  assert.equal(s.price.type, "text"); // 1 of 3 is not numeric, below the 80% rule
  const clean = by(rows.slice(0, 2), ["price", "day"]);
  assert.equal(clean.price.type, "number");
  assert.equal(clean.price.max, 1200);
  assert.equal(s.day.min, "2026-01-15");
  assert.equal(s.day.max, "2026-03-02");
  assert.equal(s.note.missing, 3);
  assert.equal(s.note.missingPercent, 100);
});

test("an empty table does not crash", () => {
  assert.deepEqual(columnStats([], ["a"]).map(s => [s.missing, s.missingPercent, s.min]), [[0, 0, null]]);
});
