import { handleAsk } from "../lib/handler";

export default (req: Request) => handleAsk(req, process.env);

export const config = {
  path: "/api/ask",
  // Netlify enforces this before the function runs: 5 questions a minute per visitor.
  rateLimit: { windowLimit: 5, windowSize: 60, aggregateBy: ["ip", "domain"] },
};
