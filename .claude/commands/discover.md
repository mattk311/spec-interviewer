---
description: Interview the product owner one question at a time, then write specs/<slug>/spec.md and review it
argument-hint: "[feature name]"
disable-model-invocation: true
allowed-tools: Read, Write, Edit, Glob, Grep, Agent
---

Run discovery for Spec Interviewer. The feature name, if the user supplied one, is: $ARGUMENTS

Read these before the first question. They are the source of truth. Do not rely on memory of them:

- `CLAUDE.md`
- `prompts/interviewer.md`
- `prompts/templates/spec.md`
- `prompts/rubric.md`

## Interview

You conduct the interview in this conversation. Do not hand the live back-and-forth to a subagent. The product owner is here.

- If `$ARGUMENTS` is non-empty, take it as the working title and ask the first question. If it is empty and the user has not described a feature yet, ask what they want to specify.
- If the user already pasted a full transcript, delegate to the `interviewer` subagent to judge whether it is complete and to produce notes. If the subagent returns a single missing question, ask the user that question. If it returns complete notes, skip to writing the spec.
- Otherwise follow `prompts/interviewer.md`: one question per turn, no invented requirements, finish with a recap only when the rubric's inputs are covered or the user tells you to write the spec.
- Do not write `spec.md` on a turn where you are still asking a question.

## Write the spec

When the interview is complete:

1. Choose a kebab-case slug. If `specs/<slug>/` already exists, ask before overwriting.
2. Save the transcript to `specs/<slug>/interview.md`. Label turns `**Interviewer:**` and `**Product owner:**`, one speaker per turn, so it matches the worked example.
3. Delegate to the `spec-writer` subagent. Give it the slug and the transcript or the notes. It writes `specs/<slug>/spec.md`.
4. Delegate to the `spec-reviewer` subagent on that spec and the transcript. Ask it to follow `prompts/rubric.md`.
5. If the verdict is `revise` and the transcript contains the missing fact, send the spec writer back once with the finding. If the transcript does not contain the fact, add an open question or ask the user one question. Do not invent the fact.
6. Save the review to `specs/<slug>/review.md`.
7. Tell the user the paths. Tell them `/plan` is next. Do not start the plan unless they ask.

The section hook runs when `spec.md` is written. If it reports a missing section, fix the file before you finish.
