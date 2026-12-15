import { readFileSync } from "node:fs";
import path from "node:path";

type SectionRule = {
  sections?: string[];
  sectionMustContain?: Record<string, string[]>;
};

const HEADING = /^## (.+?)\s*$/;

export function sectionBodies(text: string): Record<string, string> {
  const bodies: Record<string, string> = {};
  let current: string | null = null;
  let buffer: string[] = [];

  const flush = () => {
    if (!current) return;
    const chunk = buffer.join("\n").trim();
    bodies[current] = bodies[current] ? `${bodies[current]}\n${chunk}`.trim() : chunk;
  };

  for (const line of text.split(/\r?\n/)) {
    const match = line.match(HEADING);
    if (match?.[1]) {
      flush();
      current = match[1].trim();
      buffer = [];
    } else if (current) {
      buffer.push(line);
    }
  }
  flush();
  return bodies;
}

export function checkSections(filename: string, text: string, rules: Record<string, SectionRule>): string[] {
  const rule = rules[filename];
  if (!rule) return [`No section rules are configured for ${filename}.`];
  const bodies = sectionBodies(text);
  const problems: string[] = [];
  for (const title of rule.sections ?? []) {
    if (!(title in bodies)) {
      problems.push(`Missing section '${title}'.`);
      continue;
    }
    if (!bodies[title]?.trim()) problems.push(`Section '${title}' is empty.`);
  }
  for (const [title, needles] of Object.entries(rule.sectionMustContain ?? {})) {
    const body = bodies[title] ?? "";
    for (const needle of needles) {
      if (!body.includes(needle)) problems.push(`Section '${title}' does not contain '${needle}'.`);
    }
  }
  return problems;
}

export function loadSectionRules(): Record<string, SectionRule> {
  const raw = readFileSync(path.join(process.cwd(), "prompts", "required-sections.json"), "utf8");
  return JSON.parse(raw) as Record<string, SectionRule>;
}
