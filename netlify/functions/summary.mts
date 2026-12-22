import { handleSummary } from "../lib/summary";

export default (req: Request) => handleSummary(req, process.env);

export const config = {
  path: "/api/summary",
  // At most 3 summaries a minute per visitor. Netlify enforces this before the function runs.
  rateLimit: { windowLimit: 3, windowSize: 60, aggregateBy: ["ip", "domain"] },
};
