---
description: Review specs/<slug>/spec.md for ambiguity, missing acceptance criteria, and untestable requirements
argument-hint: "[feature-slug]"
disable-model-invocation: true
allowed-tools: Read, Write, Edit, Glob, Grep, Agent
---

Review an existing spec. The slug, if the user supplied one, is: $ARGUMENTS

Read `prompts/rubric.md` so you know the shape of the answer the reviewer should return.

1. Resolve the slug. If `$ARGUMENTS` is empty and exactly one `specs/*/spec.md` exists, use it. Otherwise ask.
2. Delegate to the `spec-reviewer` subagent. Give it the spec path and, if it exists, `specs/<slug>/interview.md`. The reviewer is read-only.
3. Save the review to `specs/<slug>/review.md` yourself, from the reviewer's reply. Do not let the reviewer edit the spec.
4. Show the verdict to the user. If it is `revise`, quote the blocking items and ask whether to fix the spec from the transcript or to go back to `/discover` for the missing fact. Do not invent the fact.
