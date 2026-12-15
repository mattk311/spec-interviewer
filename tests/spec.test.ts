import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { parseArtifacts, splitInterviewReply } from "../lib/artifacts.ts";
import { consumeRateLimit, resetRateLimits } from "../lib/rate-limit.ts";
import { parseMessages } from "../lib/messages.ts";
import { checkSections, loadSectionRules } from "../lib/sections.ts";
import { parseTranscript } from "../lib/transcript.ts";

const limits = {
  maxMessages: 16,
  maxMessageChars: 4000,
  maxTranscriptChars: 20000,
  maxUserTurns: 8,
  requireUserTail: true,
};

test("interview marker is removed and detected", () => {
  const reply = splitInterviewReply("Here is the recap.\n\nINTERVIEW_COMPLETE");
  assert.equal(reply.complete, true);
  assert.equal(reply.message.includes("INTERVIEW_COMPLETE"), false);
  assert.match(reply.message, /recap/);
});

test("artifact markers split three documents", () => {
  const parsed = parseArtifacts("noise\n<<<SPEC>>>\n# Spec\n<<<PLAN>>>\n# Plan\n<<<TASKS>>>\n# Tasks\n");
  assert.deepEqual(parsed, { spec: "# Spec", plan: "# Plan", tasks: "# Tasks" });
  assert.equal(parseArtifacts("no markers"), null);
});

test("turn cap and shape checks", () => {
  const ok = parseMessages(
    [
      { role: "user", content: "Booking" },
      { role: "assistant", content: "Who is it for?" },
      { role: "user", content: "Shop clients" },
    ],
    limits,
  );
  assert.equal(ok.ok, true);
  if (ok.ok) assert.equal(ok.userTurns, 2);

  const long: { role: "user" | "assistant"; content: string }[] = [];
  for (let index = 0; index < 9; index += 1) {
    long.push({ role: "user", content: `answer ${index}` });
    if (index < 8) long.push({ role: "assistant", content: "And then?" });
  }
  const capped = parseMessages(long, { ...limits, maxMessages: 30, requireUserTail: true });
  assert.equal(capped.ok, false);
  if (!capped.ok) assert.equal(capped.code, "turn_limit");
});

test("rate limit window", () => {
  resetRateLimits();
  assert.equal(consumeRateLimit("10.0.0.1", 1_000, 2, 10_000).ok, true);
  assert.equal(consumeRateLimit("10.0.0.1", 1_100, 2, 10_000).ok, true);
  const blocked = consumeRateLimit("10.0.0.1", 1_200, 2, 10_000);
  assert.equal(blocked.ok, false);
  if (!blocked.ok) assert.ok(blocked.retryAfterSec > 0);
  assert.equal(consumeRateLimit("10.0.0.2", 1_200, 2, 10_000).ok, true);
  assert.equal(consumeRateLimit("10.0.0.1", 12_000, 2, 10_000).ok, true);
});

test("worked example transcript and sections", () => {
  const interview = readFileSync("specs/appointment-booking/interview.md", "utf8");
  const turns = parseTranscript(interview);
  assert.ok(turns.length >= 16);
  assert.equal(turns[0]?.role, "interviewer");
  assert.ok(turns.filter((turn) => turn.role === "owner").length >= 8);
  for (let index = 1; index < turns.length; index += 1) {
    assert.notEqual(turns[index]?.role, turns[index - 1]?.role);
  }

  const rules = loadSectionRules();
  for (const filename of ["spec.md", "plan.md", "tasks.md"] as const) {
    const text = readFileSync(`specs/appointment-booking/${filename}`, "utf8");
    assert.deepEqual(checkSections(filename, text, rules), []);
  }
});
