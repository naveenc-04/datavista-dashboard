import * as XLSX from "xlsx";
import { MAX_FILE_BYTES, readDatasetFile } from "./readDatasetFile";

const csv = (name: string, text: string) => new File([text], name, { type: "text/csv" });
const workbook = (aoa: unknown[][], name = "data.xlsx") => {
  const book = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(book, XLSX.utils.aoa_to_sheet(aoa), "Sheet1");
  return new File([XLSX.write(book, { type: "array", bookType: "xlsx" })], name);
};

test("reads a CSV, including an upper-case extension", async () => {
  const out = await readDatasetFile(csv("Sales.CSV", "region,units\nNorth,5\nSouth,7\n"));
  expect(out.name).toBe("Sales");
  expect(out.columns).toEqual(["region", "units"]);
  expect(out.rows).toHaveLength(2);
});

test("explains a CSV with headers but no rows, and an empty file", async () => {
  await expect(readDatasetFile(csv("a.csv", "region,units\n"))).rejects.toThrow("no data rows");
  await expect(readDatasetFile(csv("b.csv", ""))).rejects.toThrow("is empty");
});

test("refuses unsupported and oversized files", async () => {
  await expect(readDatasetFile(new File(["hello"], "notes.txt"))).rejects.toThrow("not supported");
  const big = new File(["x"], "big.csv");
  Object.defineProperty(big, "size", { value: MAX_FILE_BYTES + 1 });
  await expect(readDatasetFile(big)).rejects.toThrow("larger than 10 MB");
});

test("reads an Excel file and keeps a column whose first cell is blank", async () => {
  const out = await readDatasetFile(workbook([["city", "rating"], ["Pune", ""], ["Mumbai", 4]]));
  expect(out.columns).toEqual(["city", "rating"]);
  expect(out.rows).toHaveLength(2);
});

test("explains a file that only pretends to be Excel", async () => {
  await expect(readDatasetFile(new File(["not really a spreadsheet at all"], "fake.xlsx"))).rejects.toThrow(
    /no column headers|damaged|no data rows/,
  );
});
