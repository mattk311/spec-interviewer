---
name: spec-quality
description: "Quality rubric for a feature spec. Use when interviewing, writing a spec, or reviewing one for ambiguity, missing acceptance criteria, and untestable requirements."
when_to_use: "A spec is being drafted or reviewed, or the interviewer is deciding whether discovery is finished."
paths: specs/**/spec.md
---

# Spec quality

Read `prompts/rubric.md` and apply it. That file is the rubric. This skill is the procedure.

## While interviewing

Discovery is finished only when a spec writer could satisfy the rubric's blocking checks from the transcript alone, or the product owner has said to stop. If a cutoff, actor, or non-goal is missing, the next question is about that gap. Do not paper over it with a plausible default.

## While writing

After the draft is on disk, walk the blocking checks in `prompts/rubric.md` from 1 to 10. If a check fails because a fact is missing, add an open question. Do not invent the fact.

## While reviewing

Return the review shape defined in `prompts/rubric.md`. Verdict `pass` means no blocking check failed. Verdict `revise` means at least one did. Notes are for non-blocking observations. Do not edit the spec during a review.

## What the hook does not do

`.claude/hooks/validate_spec.py` checks that the required sections exist, are non-empty, and that acceptance criteria contain Given, When, and Then. It does not judge ambiguity or traceability. A file can pass the hook and still deserve `revise`. Say so when that happens.
