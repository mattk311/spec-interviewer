export type Effort = "low" | "medium" | "high" | "xhigh" | "max";

const EFFORTS = new Set<Effort>(["low", "medium", "high", "xhigh", "max"]);

function intEnv(name: string, fallback: number, min: number, max: number): number {
  const raw = process.env[name]?.trim();
  if (!raw) return fallback;
  const value = Number(raw);
  if (!Number.isInteger(value) || value < min || value > max) return fallback;
  return value;
}

export function hasApiKey(): boolean {
  return Boolean(process.env.ANTHROPIC_API_KEY?.trim());
}

export function effort(): Effort {
  const raw = process.env.SPEC_EFFORT?.trim() ?? "low";
  return EFFORTS.has(raw as Effort) ? (raw as Effort) : "low";
}

export function publicConfig() {
  return {
    model: process.env.ANTHROPIC_MODEL?.trim() || "claude-haiku-5-5",
    maxUserTurns: intEnv("SPEC_MAX_USER_TURNS", 8, 1, 30),
    interviewMaxTokens: intEnv("SPEC_INTERVIEW_MAX_TOKENS", 800, 128, 4096),
    generateMaxTokens: intEnv("SPEC_GENERATE_MAX_TOKENS", 8000, 512, 16000),
    rateLimitRequests: intEnv("SPEC_RATE_LIMIT_REQUESTS", 20, 1, 1000),
    rateLimitWindowMs: intEnv("SPEC_RATE_LIMIT_WINDOW_MS", 60 * 60 * 1000, 1000, 24 * 60 * 60 * 1000),
    maxMessageChars: intEnv("SPEC_MAX_MESSAGE_CHARS", 4000, 200, 20000),
    maxTranscriptChars: intEnv("SPEC_MAX_TRANSCRIPT_CHARS", 20000, 1000, 100000),
    effort: effort(),
  };
}
