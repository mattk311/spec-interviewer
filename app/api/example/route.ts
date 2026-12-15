import { NextResponse } from "next/server";
import { readExampleFile } from "@/lib/prompts";
import { parseTranscript } from "@/lib/transcript";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const turns = parseTranscript(readExampleFile("interview.md"));
  return NextResponse.json({
    title: "Northline Barbers online booking",
    slug: "appointment-booking",
    messages: turns.map((turn) => ({
      role: turn.role === "owner" ? "user" : "assistant",
      content: turn.content,
    })),
    spec: readExampleFile("spec.md"),
    plan: readExampleFile("plan.md"),
    tasks: readExampleFile("tasks.md"),
  });
}
