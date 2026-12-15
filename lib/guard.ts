import { NextResponse } from "next/server";
import { clientKey } from "./client-key";
import { hasApiKey, publicConfig } from "./config";
import { consumeRateLimit } from "./rate-limit";

export function jsonError(status: number, code: string, message: string, extra?: Record<string, unknown>) {
  return NextResponse.json({ code, message, ...extra }, { status });
}

export function guardModelRequest(request: Request): NextResponse | null {
  if (!hasApiKey()) {
    return jsonError(
      503,
      "not_configured",
      "This demo is running without an Anthropic API key. Replay the worked example, or add ANTHROPIC_API_KEY on the server.",
    );
  }
  const config = publicConfig();
  const decision = consumeRateLimit(
    clientKey(request),
    Date.now(),
    config.rateLimitRequests,
    config.rateLimitWindowMs,
  );
  if (!decision.ok) {
    const minutes = Math.max(1, Math.ceil(decision.retryAfterSec / 60));
    return jsonError(
      429,
      "rate_limited",
      `Too many requests from this network for a public demo. Try again in about ${minutes} minute${minutes === 1 ? "" : "s"}.`,
      { retryAfterSec: decision.retryAfterSec },
    );
  }
  return null;
}

export async function readJson(request: Request): Promise<{ ok: true; body: unknown } | { ok: false; response: NextResponse }> {
  try {
    return { ok: true, body: await request.json() };
  } catch {
    return { ok: false, response: jsonError(400, "bad_json", "The request body was not JSON.") };
  }
}
