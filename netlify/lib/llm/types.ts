export type LlmRequest = { system: string; prompt: string; json?: boolean };

export interface LlmProvider {
  name: string;
  generate(request: LlmRequest): Promise<string>;
}

export class LlmError extends Error {
  constructor(
    public kind: "quota" | "config" | "unavailable" | "bad_response",
    message: string,
    public retryAfterSeconds?: number,
    public daily = false,
  ) {
    super(message);
  }
}
