# Constitution

Spec Interviewer captures a feature in a spec, a technical plan, and an ordered task list before anyone writes product code. The spec is the contract. The plan is one way to meet it. The tasks are the plan cut into reviewable slices.

This file is the project constitution for Claude Code sessions in this repository.

## Principles

1. **Spec before code.** Do not implement a feature that does not have `specs/<slug>/spec.md`. Do not treat a chat message as a substitute for the file.
2. **The transcript is the source of product truth.** Requirements come from the product owner. Do not invent users, cutoffs, or edge cases to make the spec feel complete. Unanswered decisions go under Open questions.
3. **One question at a time.** During discovery, ask a single question and wait. A list of questions hides which answer matters.
4. **Testable or it is not a requirement.** Acceptance criteria are Given / When / Then. The Then clause is something a person can observe. "Handle errors gracefully" is not a criterion.
5. **Non-goals are part of the spec.** Writing them down is how this version stays small.
6. **The spec does not pick a stack.** Frameworks, schemas, and routes belong in `plan.md`. If a technical choice changes what a user can do, it was a product decision and it belongs back in the spec.
7. **Tasks follow the spec.** A task that adds behavior the spec does not describe is out of scope. A task is done when its "Done when" line is true, in order.
8. **Same words in both surfaces.** The prompts under `prompts/` are the source of truth for the interviewer, the spec writer, the architect, the rubric, and the templates. The Claude Code agents and the web demo both follow those files. Do not fork a second copy of a template inside an agent or a React component.

## Where files go

```text
specs/<feature-slug>/interview.md   transcript, when one is saved
specs/<feature-slug>/spec.md        problem, users, stories, acceptance, non-goals, open questions
specs/<feature-slug>/plan.md        technical plan
specs/<feature-slug>/tasks.md       ordered task list
specs/<feature-slug>/review.md      spec review, when one is saved
```

`<feature-slug>` is lowercase kebab-case. Do not overwrite an existing directory unless the person in the session agrees.

## Commands

- `/discover` interviews the product owner, then writes the spec and runs the reviewer.
- `/plan` writes `plan.md` from the spec.
- `/tasks` writes `tasks.md` from the spec and the plan.
- `/review-spec` runs the spec reviewer and saves the review.

## Definition of a ready spec

A spec is ready when `prompts/rubric.md` has no blocking findings and `.claude/hooks/validate_spec.py` accepts the file. The hook checks required sections. The reviewer checks ambiguity, missing acceptance criteria, and untestable requirements. Both have to be satisfied. Passing the hook is not the same as passing the review.
