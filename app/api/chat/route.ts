import { NextResponse } from "next/server";
import { complete, ModelError } from "@/lib/anthropic";
import { splitInterviewReply } from "@/lib/artifacts";
import { publicConfig } from "@/lib/config";
import { guardModelRequest, jsonError, readJson } from "@/lib/guard";
import { parseMessages } from "@/lib/messages";
import { interviewerSystemPrompt } from "@/lib/prompts";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function POST(request: Request) {
  const blocked = guardModelRequest(request);
  if (blocked) return blocked;

  const payload = await readJson(request);
  if (!payload.ok) return payload.response;

  const config = publicConfig();
  const messages = payload.body && typeof payload.body === "object" ? (payload.body as { messages?: unknown }).messages : undefined;
  const parsed = parseMessages(messages, {
    maxMessages: config.maxUserTurns * 2,
    maxMessageChars: config.maxMessageChars,
    maxTranscriptChars: config.maxTranscriptChars,
    maxUserTurns: config.maxUserTurns,
    requireUserTail: true,
  });
  if (!parsed.ok) return jsonError(parsed.status, parsed.code, parsed.message);

  try {
    const closing = parsed.userTurns >= config.maxUserTurns;
    const result = await complete({
      system: interviewerSystemPrompt(closing),
      messages: parsed.messages,
      maxTokens: config.interviewMaxTokens,
      effort: config.effort,
      model: config.model,
    });
    const reply = splitInterviewReply(result.text);
    return NextResponse.json({
      message: reply.message || "I have enough to write the spec from what you told me.",
      complete: reply.complete || closing,
      truncated: result.truncated,
      userTurns: parsed.userTurns,
      maxUserTurns: config.maxUserTurns,
    });
  } catch (error) {
    if (error instanceof ModelError) return jsonError(error.status, error.code, error.message);
    console.error(error);
    return jsonError(500, "internal", "Something went wrong before the interviewer answered.");
  }
}
