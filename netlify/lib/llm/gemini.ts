import { LlmError, LlmProvider } from "./types";

export function geminiProvider(apiKey: string, model: string, fetchImpl: typeof fetch = fetch): LlmProvider {
  return {
    name: "Gemini",
    async generate({ system, prompt, json }) {
      let res: Response;
      try {
        res = await fetchImpl(
          `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
            body: JSON.stringify({
              systemInstruction: { parts: [{ text: system }] },
              contents: [{ role: "user", parts: [{ text: prompt }] }],
              generationConfig: json ? { responseMimeType: "application/json" } : {},
            }),
            signal: AbortSignal.timeout(20000),
          },
        );
      } catch {
        throw new LlmError("unavailable", "Could not reach Gemini.");
      }

      if (!res.ok) {
        const body = await res.text();
        if (res.status === 429) {
          const delay = body.match(/"retryDelay":\s*"(\d+)/);
          throw new LlmError("quota", "Gemini quota reached.", delay ? Number(delay[1]) : undefined, /PerDay/i.test(body));
        }
        console.error("Gemini error", res.status, body.slice(0, 500));
        if ([400, 401, 403, 404].includes(res.status))
          throw new LlmError("config", "Gemini rejected the request. Check the API key and model name.");
        throw new LlmError("unavailable", "Gemini is temporarily unavailable.");
      }

      const data: any = await res.json();
      const text = data?.candidates?.[0]?.content?.parts
        ?.filter((p: any) => !p.thought)
        .map((p: any) => p.text ?? "")
        .join("");
      if (!text) throw new LlmError("bad_response", "Gemini returned an empty answer.");
      return text;
    },
  };
}
