// To add another provider: implement LlmProvider in a new file and add a case here.
import { geminiProvider } from "./gemini";
import { LlmError, LlmProvider } from "./types";

export function getProvider(env: Record<string, string | undefined>): LlmProvider {
  const name = env.LLM_PROVIDER || "gemini";
  if (name === "gemini") {
    if (!env.GEMINI_API_KEY) throw new LlmError("config", "The server has no GEMINI_API_KEY set.");
    return geminiProvider(env.GEMINI_API_KEY, env.GEMINI_MODEL || "gemini-3.5-flash-lite");
  }
  throw new LlmError("config", `Unknown LLM_PROVIDER "${name}".`);
}
