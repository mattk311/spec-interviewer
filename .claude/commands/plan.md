---
description: Write specs/<slug>/plan.md from an accepted spec
argument-hint: "[feature-slug]"
disable-model-invocation: true
allowed-tools: Read, Write, Edit, Glob, Grep, Agent
---

Write the technical plan for an existing spec. The slug, if the user supplied one, is: $ARGUMENTS

Read `prompts/architect.md` and `prompts/templates/plan.md` before delegating.

1. Resolve the slug. If `$ARGUMENTS` is empty, look under `specs/` for directories that contain `spec.md`. If there is one, use it. If there are several, ask which one. If there are none, tell the user to run `/discover` first.
2. Read `specs/<slug>/spec.md`. If `review.md` exists and the verdict is `revise`, stop and say the spec is not accepted yet.
3. Delegate to the `architect` subagent. Instruct it to write only `specs/<slug>/plan.md`, to follow the plan template, and not to edit the spec or invent product behavior.
4. When it returns, Read the plan and confirm the required `##` headings are present: Summary, Architecture, Data model, Interfaces, Risks, Testing.
5. Tell the user the path. Tell them `/tasks` is next. Do not write the task list unless they ask.
