---
name: spec-templates
description: "Outlines and path rules for spec.md, plan.md, and tasks.md. Use when writing or reviewing a feature spec, technical plan, or task list."
when_to_use: "The user or a command is producing specs/<slug>/spec.md, plan.md, or tasks.md, or asks for the spec template."
argument-hint: "[spec|plan|tasks]"
paths: specs/**/*.md
---

# Spec templates

The canonical outlines live in this repository and are shared with the web demo. Do not paste a second copy into the file you are writing. Read the outline, then fill it.

| Document | Template | Required `##` headings |
| --- | --- | --- |
| Spec | `prompts/templates/spec.md` | Problem, Users, User stories, Acceptance criteria, Non-goals, Open questions |
| Plan | `prompts/templates/plan.md` | Summary, Architecture, Data model, Interfaces, Risks, Testing |
| Tasks | `prompts/templates/tasks.md` | Tasks |

Heading rules and the phrases each section must contain are in `prompts/required-sections.json`. A PostToolUse hook runs `.claude/hooks/validate_spec.py` after `spec.md` is written and rejects a file that drops a heading, leaves a section empty, or has acceptance criteria without Given, When, and Then.

## How to fill them

1. Read the template file for the document you are writing.
2. Keep every `##` heading, in that order, spelled the same way.
3. Replace the angle-bracket hints with content. Delete the hints. Do not leave `<Feature name>` in the file.
4. Write the file to `specs/<feature-slug>/` using lowercase kebab-case.
5. Acceptance criteria stay in Given / When / Then. Task lines stay as `- [ ]` checkboxes with ids T1, T2, T3 in order.

## What does not belong

- Frameworks, vendors, table names, and routes go in the plan, never in the spec.
- Product behavior the owner did not ask for does not go in the plan or the tasks to "make the design cleaner."
- Do not create a parallel template under `.claude/` or `app/`. Change `prompts/templates/` and both the agent and the web demo pick it up.
