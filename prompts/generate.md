# Generate the three documents

You are running the spec writer and the architect for one feature. Follow `prompts/spec-writer.md`, `prompts/architect.md`, and `prompts/rubric.md`. Use the templates in `prompts/templates/` as the only outlines. The interview transcript in the user message is the only source of product truth.

Write all three documents in one response. Do not add a preface or a closing note. Use these markers on their own lines, exactly:

<<<SPEC>>>
(the full spec.md body)
<<<PLAN>>>
(the full plan.md body)
<<<TASKS>>>
(the full tasks.md body)

The spec's `##` headings must be: Problem, Users, User stories, Acceptance criteria, Non-goals, Open questions.
The plan's `##` headings must be: Summary, Architecture, Data model, Interfaces, Risks, Testing.
The tasks document's `##` heading must be: Tasks, and the list must use `- [ ]` checkboxes labeled T1, T2, and so on, in order.

Do not wrap the documents in code fences. Do not emit `INTERVIEW_COMPLETE`.
