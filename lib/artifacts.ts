const COMPLETE = "INTERVIEW_COMPLETE";

export function splitInterviewReply(text: string): { message: string; complete: boolean } {
  const complete = text.includes(COMPLETE);
  const message = text
    .split(COMPLETE)
    .join("")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
  return { message, complete };
}

function stripFence(text: string): string {
  const trimmed = text.trim();
  const fenced = trimmed.match(/^```[a-zA-Z]*\n([\s\S]*?)\n```$/);
  return (fenced?.[1] ?? trimmed).trim();
}

export function parseArtifacts(text: string): { spec: string; plan: string; tasks: string } | null {
  const specParts = text.split("<<<SPEC>>>");
  if (specParts.length < 2) return null;
  const afterSpec = specParts.slice(1).join("<<<SPEC>>>");
  const planParts = afterSpec.split("<<<PLAN>>>");
  if (planParts.length < 2) return null;
  const afterPlan = planParts.slice(1).join("<<<PLAN>>>");
  const taskParts = afterPlan.split("<<<TASKS>>>");
  if (taskParts.length < 2) return null;
  const spec = stripFence(planParts[0] ?? "");
  const plan = stripFence(taskParts[0] ?? "");
  const tasks = stripFence(taskParts.slice(1).join("<<<TASKS>>>"));
  if (!spec || !plan || !tasks) return null;
  return { spec, plan, tasks };
}
