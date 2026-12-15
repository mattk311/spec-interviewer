import { readFileSync } from "node:fs";
import path from "node:path";
import type { ChatMessage } from "./messages";

function readPrompt(name: string): string {
  return readFileSync(path.join(process.cwd(), "prompts", name), "utf8");
}

let interviewerBody: string | null = null;
let generateBody: string | null = null;

export function interviewerSystemPrompt(closing: boolean): string {
  interviewerBody ??= readPrompt("interviewer.md");
  if (!closing) return interviewerBody;
  return [
    interviewerBody,
    "",
    "The interview turn budget is now used up. Do not ask another question. Recap only what the product owner said, then end with a line that contains only INTERVIEW_COMPLETE.",
  ].join("\n");
}

export function generateSystemPrompt(): string {
  if (generateBody) return generateBody;
  const parts = [
    readPrompt("generate.md"),
    readPrompt("spec-writer.md"),
    readPrompt("architect.md"),
    readPrompt("rubric.md"),
    `## Template: spec.md\n\n${readPrompt("templates/spec.md")}`,
    `## Template: plan.md\n\n${readPrompt("templates/plan.md")}`,
    `## Template: tasks.md\n\n${readPrompt("templates/tasks.md")}`,
  ];
  generateBody = parts.join("\n\n---\n\n");
  return generateBody;
}

export function transcriptToPrompt(messages: ChatMessage[]): string {
  const lines = ["Interview transcript:", ""];
  for (const message of messages) {
    const speaker = message.role === "user" ? "Product owner" : "Interviewer";
    const content = message.content.replaceAll("INTERVIEW_COMPLETE", "").trim();
    lines.push(`**${speaker}:** ${content}`, "");
  }
  lines.push("Write the spec, the plan, and the tasks from this transcript only.");
  return lines.join("\n");
}

export function readExampleFile(name: string): string {
  return readFileSync(path.join(process.cwd(), "specs", "appointment-booking", name), "utf8");
}
