# Spec Interviewer

**Live demo:** https://spec-interviewer-mattk311-7011.vercel.app

A requirements interviewer for [Matt Kennedy](https://github.com/mattk311). It asks a product owner one question at a time, then writes three files: a spec, a technical plan, and an ordered task list.

The same prompts drive two surfaces. In Claude Code they are slash commands, subagents, skills, and hooks. On the web, anyone with the link can try the interview without installing Claude Code. The web app calls the Anthropic API on the server only.

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Fmattk311%2Fspec-interviewer&env=ANTHROPIC_API_KEY&envDescription=Server-side%20Anthropic%20API%20key.%20The%20browser%20never%20sees%20it.&envLink=https%3A%2F%2Fconsole.anthropic.com%2Fsettings%2Fkeys&project-name=spec-interviewer&framework=nextjs)

![Spec Interviewer replaying the Northline Barbers example, with the interview on the left and the spec on the right](docs/web-demo.png)

## Why spec-driven development

Most features start as a sentence in a chat and turn into code before anyone has said what "done" means. The expensive mistakes are the ones that were never requirements: an actor nobody named, a cutoff nobody picked, a feature this version was never supposed to include.

Spec-driven development writes that down first, in the same spirit as [GitHub Spec Kit](https://github.com/github/spec-kit) and Kiro-style specs. This repo is a small, readable version of that loop:

1. Interview until the product rules are explicit.
2. Write a spec a tester could execute.
3. Write a plan that does not invent product behavior.
4. Cut the plan into ordered tasks.

Nothing here is generated from a guessed persona. If the product owner did not say it, it is an open question, not a requirement.

## What you get

| Piece | Where | Role |
| --- | --- | --- |
| Constitution | `CLAUDE.md` | Principles every Claude Code session in this repo follows |
| Slash commands | `.claude/commands/` | `/discover`, `/plan`, `/tasks`, `/review-spec` |
| Subagents | `.claude/agents/` | Interviewer, spec writer, architect, spec reviewer |
| Skills | `.claude/skills/` | Template contract and the quality rubric |
| Hooks | `.claude/settings.json` | Section check and a progress log after a spec file is written |
| Shared prompts | `prompts/` | The only copy of the interviewer, templates, and rubric |
| Worked example | `specs/appointment-booking/` | A full interview, spec, plan, tasks, and review |
| Web demo | `app/` | The same interview in a browser |

## Architecture

```mermaid
flowchart LR
  subgraph prompts [prompts]
    P[Interviewer, templates, rubric]
  end

  subgraph claude [Claude Code]
    Cmd[Slash commands]
    Agents[Subagents]
    Skills[Skills]
    Hooks[PostToolUse hooks]
  end

  subgraph output [specs/feature-slug]
    Spec[spec.md]
    Plan[plan.md]
    Tasks[tasks.md]
  end

  subgraph web [Web demo]
    Page[Interview page]
    API[Server routes]
  end

  P --> Cmd
  P --> Agents
  P --> Skills
  P --> API
  Cmd --> Agents
  Agents --> Spec
  Agents --> Plan
  Agents --> Tasks
  Spec --> Hooks
  Page --> API
  API --> Download[spec.md plan.md tasks.md]
```

`prompts/` is the source of truth. Agents and skills tell Claude to read those files. The web server loads the same files into the model request. Changing a template heading means changing it once. The section list in `prompts/required-sections.json` is what both the Claude Code hook and the web generator check.

## Use it in Claude Code

Open this repository in Claude Code. Python 3 is required for the hooks. The commands are manual (`disable-model-invocation: true`), so they run when you type them.

### `/discover`

1. Run `/discover` or `/discover online booking for a barbershop`.
2. Claude reads `prompts/interviewer.md` and asks one question. Answer it. It asks another. It does not dump a questionnaire, and it does not invent users or cutoffs you have not stated.
3. When the problem, the actors, the rules, and the non-goals are covered (or you say to stop), it saves the transcript to `specs/<slug>/interview.md`.
4. The `spec-writer` subagent writes `specs/<slug>/spec.md` from `prompts/templates/spec.md`.
5. The `spec-reviewer` subagent checks that file against `prompts/rubric.md` for ambiguity, missing acceptance criteria, and untestable requirements. The review is saved to `specs/<slug>/review.md`.
6. If the reviewer says `revise` and the transcript already has the fact, the spec is fixed. If the transcript does not have the fact, the gap becomes an open question or one more interview question. It is not filled in.

### `/plan` and `/tasks`

`/plan appointment-booking` sends the accepted spec to the `architect` subagent, which writes `plan.md` and does not edit the spec.

`/tasks appointment-booking` requires both files and writes `tasks.md`: checkbox items T1, T2, T3 in the order they should be done, each with a "Done when" line.

`/review-spec appointment-booking` runs the reviewer again without letting it edit the spec.

If you leave the slug off and there is exactly one feature under `specs/`, that feature is used. If there are several, Claude asks which one.

## How the pieces fit

**Constitution.** `CLAUDE.md` is loaded into every session. It says spec before code, one question at a time, testable or it is not a requirement, and no second copy of a template.

**Subagents.** Each file in `.claude/agents/` has `name` and `description` frontmatter, a tool list, and a system prompt. The interviewer and the reviewer cannot write files. The spec writer and the architect can, and only the file they were asked for. Descriptions tell the main session when to delegate. The live interview stays in the main conversation, because that is where the product owner is. The interviewer subagent is for a transcript that arrived in one paste.

**Skills.** `spec-templates` is the outline contract (which headings, which paths). `spec-quality` is the procedure for the rubric. Subagents preload them with the `skills` field, and both skills also activate from `paths` when a file under `specs/` is in play. The long text still lives in `prompts/`, which the skill tells Claude to read.

**Hooks.** `.claude/settings.json` registers two `PostToolUse` command hooks on `Write` and `Edit` under `specs/`:

- `validate_spec.py` reads the file just written and checks `prompts/required-sections.json`. A spec must contain Problem, Users, User stories, Acceptance criteria, Non-goals, and Open questions, and the acceptance criteria must contain Given, When, and Then. A miss prints a `decision: "block"` result and exits 2, so Claude sees it and can fix the file. A pass adds a short factual note to the conversation.
- `log_progress.py` appends a line to `.claude/logs/progress.log` (gitignored) and never blocks.

The hook does not judge ambiguity. A file can pass the hook and still get `revise` from the reviewer. That split is deliberate.

Try the check on the worked example:

```bash
python3 .claude/hooks/validate_spec.py --file specs/appointment-booking/spec.md
```

Formats follow the current Claude Code docs: command and skill frontmatter, subagent frontmatter (`name`, `description`, `tools`, `model`, `permissionMode`, `skills`, and the rest used here), and the hooks schema (`matcher`, `type: command`, `if`, `command`, `timeout`, `statusMessage`).

## Worked example

`specs/appointment-booking/` is a complete run for Northline Barbers, a three-chair shop that still keeps the book on paper.

- `interview.md` is the transcript, one question per turn.
- `spec.md` is the spec: problem, users, stories, Given/When/Then, non-goals, open questions.
- `plan.md` is one boring architecture that can enforce the spec, including the double-booking race.
- `tasks.md` is the ordered build list.
- `review.md` is the reviewer verdict: pass.

The web demo replays this transcript without calling the model.

## Web demo

Without a key the page still loads, says so, and offers the replay.

![The spec on a narrow screen, with Spec, Plan, and Tasks tabs and a download button](docs/web-demo-mobile.png)

### Run it locally

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Leave `ANTHROPIC_API_KEY` empty to use the worked example. Paste a key into `.env.local` to interview for real. Do not commit that file.

```bash
npm test
npm run lint
npm run typecheck
npm run build
```

`npm run typecheck` needs the types Next generates. Run `npm run dev` or `npm run build` once if TypeScript says `.next/types` is missing. `npm run build` typechecks on its own.

### What a live session does

The browser sends the transcript to `/api/chat`. The server loads `prompts/interviewer.md`, calls the Messages API, and returns one question. When the model finishes, or when you click "Write the documents", `/api/generate` loads the spec writer, the architect, the templates, and the rubric, and returns `spec.md`, `plan.md`, and `tasks.md` for download.

The model defaults to `claude-haiku-5-5` (`ANTHROPIC_MODEL`). Effort defaults to `low` (`SPEC_EFFORT`). Sampling parameters are not sent. The API version header is `2026-10-21`. The key is read from the environment on the server and is never sent to the browser.

### Cost guards

There is no database. Limits are enforced in the request:

| Guard | Default | What you see |
| --- | --- | --- |
| Answers per conversation | 8 (`SPEC_MAX_USER_TURNS`) | The 8th answer closes the interview. A 9th is refused, and you can still generate from what you have. |
| Output tokens | 800 per question, 8000 for the three documents | A truncated generation says so instead of returning a partial spec. |
| Input size | 4000 characters per message, 20000 for the transcript | The request is rejected before the model is called. |
| Per-IP rate | 20 requests per hour | A plain message with about how long to wait. |

The turn cap is counted from the transcript in the request, so it holds even when the server process changes. The IP limit is in memory, which on Vercel means per running instance. It is a backstop against a hot instance, not a global counter. Refreshing the page starts a new interview. The hourly cap still applies.

## Deploy to Vercel

This repo is not deployed. Deploy it when the API key exists.

The button at the top clones the GitHub repo, sets the framework to Next.js, and asks for `ANTHROPIC_API_KEY`.

Manual steps:

1. Create a key at [console.anthropic.com/settings/keys](https://console.anthropic.com/settings/keys).
2. In Vercel, choose **Add New → Project** and import `mattk311/spec-interviewer`.
3. Framework preset: **Next.js**. Root directory: the repository root. Node.js 20 or newer.
4. Add an environment variable named `ANTHROPIC_API_KEY` with the key. Apply it to Production (and Preview, if you want preview deploys to interview for real).
5. Optional: `ANTHROPIC_MODEL` (`claude-haiku-5-5` if unset) and any `SPEC_*` variable from `.env.example`.
6. Deploy.
7. Open the deployment URL. An amber notice means the key was not available at runtime. Add it under **Project → Settings → Environment Variables** and redeploy. The home page is rendered per request, so a new deployment picks the key up.

The key stays in Vercel's environment. It is not a `NEXT_PUBLIC_` variable and it is not in the client bundle.

## License

MIT. Copyright Matt Kennedy.
