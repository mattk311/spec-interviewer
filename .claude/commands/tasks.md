---
description: Write an ordered specs/<slug>/tasks.md from the spec and the plan
argument-hint: "[feature-slug]"
disable-model-invocation: true
allowed-tools: Read, Write, Edit, Glob, Grep, Agent
---

Write the ordered task list for a feature that already has a spec and a plan. The slug, if the user supplied one, is: $ARGUMENTS

Read `prompts/architect.md` and `prompts/templates/tasks.md` before delegating.

1. Resolve the slug the same way `/plan` does. Require both `specs/<slug>/spec.md` and `specs/<slug>/plan.md`. If the plan is missing, tell the user to run `/plan` first.
2. Delegate to the `architect` subagent. Instruct it to write only `specs/<slug>/tasks.md`, using the spec and the plan, with checkbox tasks T1, T2, T3 in the order they should be done, each with a Done when line.
3. Read the file back. Confirm the Tasks section is present and that every task is a checkbox that names an observable result. Confirm no task implements a non-goal from the spec.
4. Tell the user the path and the first task.
