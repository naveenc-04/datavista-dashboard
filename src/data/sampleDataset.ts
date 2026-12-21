import { Dataset, Row } from "../types/dataset";

export const SAMPLE_DATASET_ID = "sample-sales";

const REGIONS = ["North", "South", "East", "West"];
const PRODUCTS = [
  { name: "Laptop", price: 55000 },
  { name: "Monitor", price: 12000 },
  { name: "Keyboard", price: 1500 },
  { name: "Headphones", price: 2500 },
  { name: "Webcam", price: 3000 },
];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun"];

// Made-up sales data. It is generated without randomness so it is the same on every load.
export function createSampleDataset(): Dataset {
  const rows: Row[] = Array.from({ length: 60 }, (_, i) => {
    const product = PRODUCTS[(i * 3) % PRODUCTS.length];
    const units = 2 + ((i * 7) % 19);
    return {
      orderId: 1001 + i,
      month: MONTHS[Math.floor(i / 10)],
      region: REGIONS[(i + Math.floor(i / 4)) % REGIONS.length],
      product: product.name,
      units,
      revenue: units * product.price,
      rating: 3 + (i % 3),
    };
  });

  // A few blanks and repeated rows, so the data quality features have something to find.
  [8, 23, 41].forEach(i => (rows[i].rating = ""));
  [17, 36].forEach(i => (rows[i].region = ""));
  rows.splice(12, 0, { ...rows[11] });
  rows.splice(48, 0, { ...rows[47] });

  return {
    id: SAMPLE_DATASET_ID,
    name: "Sample sales",
    rows,
    columns: Object.keys(rows[0]),
  };
}
