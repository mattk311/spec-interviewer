# Spec quality rubric

Use this when writing a spec and when reviewing one. A spec is ready for a plan when every blocking check passes.

## Blocking

1. **Problem.** The Problem section describes the situation and the cost of leaving it, not the product slogan and not a technical design.
2. **Users.** Each user is a person with a goal. "The user" as the only actor is a failure when the transcript named more than one.
3. **Traceable.** Every story and every criterion comes from the transcript. Anything the team invented is either deleted or moved to Open questions.
4. **Stories.** Each user story names the actor, the action, and why they care.
5. **Acceptance criteria.** Every story has at least one Given / When / Then. Rules that apply across stories (cutoffs, conflicts, closed days) have their own Given / When / Then.
6. **Observable.** Each Then can be checked by looking at the screen, the stored record, or a message that was or was not sent. "The system handles it", "it works", and "it is fast" are failures.
7. **Numbers.** Words such as soon, later, quickly, intuitive, several, and a few do not appear unless a number or an explicit "not specified" sits next to them.
8. **Non-goals.** The section exists and lists what this version will not do. An empty non-goal section is allowed only when the transcript truly had none, and the spec says that.
9. **Open questions.** Unanswered product decisions are questions, not silent guesses. "None" is allowed when the transcript closed them.
10. **No design leakage.** The spec does not name frameworks, databases, cloud vendors, or route paths.

## Notes, not blocking

- A tie-break the owner did not state, if it is labeled as a tie-break and the outcome is deterministic.
- A technical choice (email vendor, hosting) recorded as out of the spec.
- Wording that is clear but could be shorter.

## Review output

Write the review in this shape:

```markdown
# Spec review

## Verdict

pass

## Blocking

- None.

## Notes

- One note per observation, tied to a section.
```

Use `revise` instead of `pass` when any blocking check fails. Under Blocking, name the section and the missing or untestable text. Do not rewrite the spec in the review.
