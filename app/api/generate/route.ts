import { NextResponse } from "next/server";
import { parseArtifacts } from "@/lib/artifacts";
import { complete, ModelError } from "@/lib/anthropic";
import { publicConfig } from "@/lib/config";
import { guardModelRequest, jsonError, readJson } from "@/lib/guard";
import { parseMessages } from "@/lib/messages";
import { generateSystemPrompt, transcriptToPrompt } from "@/lib/prompts";
import { checkSections, loadSectionRules } from "@/lib/sections";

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
    maxMessages: config.maxUserTurns * 2 + 1,
    maxMessageChars: config.maxMessageChars,
    maxTranscriptChars: config.maxTranscriptChars,
    maxUserTurns: config.maxUserTurns,
    requireUserTail: false,
  });
  if (!parsed.ok) return jsonError(parsed.status, parsed.code, parsed.message);
  if (!parsed.messages.some((message) => message.role === "user")) {
    return jsonError(400, "empty", "Tell the interviewer what you want to specify before writing the spec.");
  }

  try {
    const result = await complete({
      system: generateSystemPrompt(),
      messages: [{ role: "user", content: transcriptToPrompt(parsed.messages) }],
      maxTokens: config.generateMaxTokens,
      effort: config.effort,
      model: config.model,
    });
    const documents = parseArtifacts(result.text);
    if (!documents) {
      const hint = result.truncated
        ? " The reply hit the output cap. Raise SPEC_GENERATE_MAX_TOKENS if you own the deployment."
        : "";
      return jsonError(502, "format", `The model returned documents in an unexpected shape.${hint} Try generating again.`);
    }

    const rules = loadSectionRules();
    const problems = [
      ...checkSections("spec.md", documents.spec, rules).map((item) => `spec.md: ${item}`),
      ...checkSections("plan.md", documents.plan, rules).map((item) => `plan.md: ${item}`),
      ...checkSections("tasks.md", documents.tasks, rules).map((item) => `tasks.md: ${item}`),
    ];
    if (problems.length > 0) {
      return jsonError(
        502,
        "incomplete",
        `The draft was missing required sections (${problems.slice(0, 3).join(" ")}). Try generating again.`,
      );
    }

    return NextResponse.json({ ...documents, truncated: result.truncated });
  } catch (error) {
    if (error instanceof ModelError) return jsonError(error.status, error.code, error.message);
    console.error(error);
    return jsonError(500, "internal", "Something went wrong while writing the documents.");
  }
}
