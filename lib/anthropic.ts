import type { Effort } from "./config";
import type { ChatMessage } from "./messages";

export class ModelError extends Error {
  readonly status: number;
  readonly code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.name = "ModelError";
    this.status = status;
    this.code = code;
  }
}

type ContentBlock = { type: string; text?: string };

type MessageResponse = {
  content?: ContentBlock[];
  stop_reason?: string | null;
};

function scrub(text: string): string {
  const key = process.env.ANTHROPIC_API_KEY?.trim();
  if (!key) return text;
  return text.split(key).join("[redacted]");
}

function friendly(status: number, body: string): ModelError {
  const detail = scrub(body).slice(0, 500);
  if (status === 401 || status === 403) {
    return new ModelError(
      status,
      "auth",
      "The API key was rejected. Check ANTHROPIC_API_KEY on the server.",
    );
  }
  if (status === 429) {
    return new ModelError(
      status,
      "provider_rate_limit",
      "The model provider is rate-limiting this demo. Wait a minute and try again.",
    );
  }
  if (status === 404) {
    return new ModelError(
      status,
      "model",
      "That model id was not found. Set ANTHROPIC_MODEL to a current Claude model such as claude-haiku-5-5.",
    );
  }
  if (status === 500 || status === 503 || status === 529) {
    return new ModelError(status, "unavailable", "The model is busy right now. Try again in a moment.");
  }
  if (status === 400) {
    console.error("anthropic 400", detail);
    return new ModelError(
      status,
      "bad_request",
      "The model rejected the request. If this persists, check ANTHROPIC_MODEL.",
    );
  }
  console.error("anthropic error", status, detail);
  return new ModelError(status, "upstream", "The interview could not be completed just now. Try again.");
}

async function post(apiKey: string, payload: Record<string, unknown>): Promise<Response> {
  return fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    signal: AbortSignal.timeout(50_000),
    headers: {
      "content-type": "application/json",
      "x-api-key": apiKey,
      "anthropic-version": "2026-10-21",
    },
    body: JSON.stringify(payload),
  });
}

export async function complete(options: {
  system: string;
  messages: ChatMessage[];
  maxTokens: number;
  effort: Effort;
  model: string;
}): Promise<{ text: string; truncated: boolean }> {
  const apiKey = process.env.ANTHROPIC_API_KEY?.trim();
  if (!apiKey) {
    throw new ModelError(503, "not_configured", "ANTHROPIC_API_KEY is not set.");
  }

  const base = {
    model: options.model,
    max_tokens: options.maxTokens,
    system: options.system,
    messages: options.messages,
  };
  let response = await post(apiKey, {
    ...base,
    thinking: { type: "disabled" },
    output_config: { effort: options.effort },
  });

  if (response.status === 400) {
    const errText = await response.text();
    if (/thinking|output_config|effort/i.test(errText)) {
      response = await post(apiKey, base);
    } else {
      throw friendly(400, errText);
    }
  }

  if (!response.ok) {
    throw friendly(response.status, await response.text());
  }

  const body = (await response.json()) as MessageResponse;
  const text = (body.content ?? [])
    .filter((block): block is { type: "text"; text: string } => block.type === "text" && typeof block.text === "string")
    .map((block) => block.text)
    .join("\n")
    .trim();

  if (!text) {
    throw new ModelError(502, "empty", "The model returned an empty reply. Try that again.");
  }

  return { text, truncated: body.stop_reason === "max_tokens" };
}
