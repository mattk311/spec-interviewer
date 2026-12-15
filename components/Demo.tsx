"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Markdown } from "./Markdown";

type Role = "user" | "assistant";

type ChatMessage = {
  role: Role;
  content: string;
};

type Documents = {
  spec: string;
  plan: string;
  tasks: string;
};

type ExamplePayload = Documents & {
  title: string;
  messages: ChatMessage[];
};

type ApiError = {
  code?: string;
  message?: string;
};

const STARTERS = [
  "Online booking for a three-chair barbershop that still uses a paper diary.",
  "A client portal where a consultancy's customers approve quotes.",
  "Receipt capture for a five-person studio that loses expenses in email.",
];

const INTRO = "Tell me what you want to specify. A sentence or two is enough. I'll ask one question at a time.";

export function Demo({
  configured,
  model,
  maxUserTurns,
}: {
  configured: boolean;
  model: string;
  maxUserTurns: number;
}) {
  const [mode, setMode] = useState<"live" | "example">("live");
  const [thread, setThread] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState<"chat" | "generate" | "replay" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [complete, setComplete] = useState(false);
  const [userTurns, setUserTurns] = useState(0);
  const [documents, setDocuments] = useState<Documents | null>(null);
  const [tab, setTab] = useState<keyof Documents>("spec");
  const [exampleTitle, setExampleTitle] = useState<string | null>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const runId = useRef(0);
  const labelId = useId();

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight });
  }, [thread, busy]);

  const shown: ChatMessage[] =
    mode === "example" ? thread : [{ role: "assistant", content: INTRO }, ...thread];
  const capped = userTurns >= maxUserTurns;
  const canType = configured && mode === "live" && !busy && !capped;

  async function readError(response: Response): Promise<string> {
    try {
      const body = (await response.json()) as ApiError;
      return body.message || "The server could not complete that request.";
    } catch {
      return "The server could not complete that request.";
    }
  }

  async function send(text: string) {
    const trimmed = text.trim();
    if (!trimmed || !canType) return;
    const next = [...thread, { role: "user" as const, content: trimmed }];
    setThread(next);
    setDraft("");
    setError(null);
    setBusy("chat");
    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ messages: next }),
      });
      if (!response.ok) {
        setError(await readError(response));
        return;
      }
      const body = (await response.json()) as {
        message: string;
        complete: boolean;
        userTurns: number;
      };
      setThread([...next, { role: "assistant", content: body.message }]);
      setComplete(body.complete);
      setUserTurns(body.userTurns);
    } catch {
      setError("The server didn't answer. If you are running this locally, check that the dev server is still up.");
    } finally {
      setBusy(null);
    }
  }

  async function generate() {
    if (!configured || busy || thread.length === 0) return;
    setError(null);
    setBusy("generate");
    try {
      const response = await fetch("/api/generate", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ messages: thread }),
      });
      if (!response.ok) {
        setError(await readError(response));
        return;
      }
      const body = (await response.json()) as Documents;
      setDocuments({ spec: body.spec, plan: body.plan, tasks: body.tasks });
      setTab("spec");
      setMode("live");
      setExampleTitle(null);
    } catch {
      setError("The server didn't answer while writing the documents.");
    } finally {
      setBusy(null);
    }
  }

  async function replay() {
    const run = ++runId.current;
    setError(null);
    setBusy("replay");
    setDocuments(null);
    setComplete(false);
    setUserTurns(0);
    setMode("example");
    setThread([]);
    try {
      const response = await fetch("/api/example");
      if (!response.ok) {
        setError(await readError(response));
        return;
      }
      const body = (await response.json()) as ExamplePayload;
      if (runId.current !== run) return;
      setExampleTitle(body.title);
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (reduce) {
        setThread(body.messages);
      } else {
        for (let index = 0; index < body.messages.length; index += 1) {
          if (runId.current !== run) return;
          await wait(index === 0 ? 150 : 380);
          if (runId.current !== run) return;
          setThread(body.messages.slice(0, index + 1));
        }
      }
      if (runId.current !== run) return;
      setDocuments({ spec: body.spec, plan: body.plan, tasks: body.tasks });
      setTab("spec");
    } catch {
      if (runId.current === run) setError("The worked example could not be loaded.");
    } finally {
      if (runId.current === run) setBusy(null);
    }
  }

  function skipReplay() {
    runId.current += 1;
    setBusy(null);
    void loadExampleImmediately();
  }

  async function loadExampleImmediately() {
    setError(null);
    setBusy("replay");
    try {
      const response = await fetch("/api/example");
      if (!response.ok) {
        setError(await readError(response));
        return;
      }
      const body = (await response.json()) as ExamplePayload;
      setMode("example");
      setExampleTitle(body.title);
      setThread(body.messages);
      setDocuments({ spec: body.spec, plan: body.plan, tasks: body.tasks });
      setTab("spec");
      setComplete(false);
      setUserTurns(0);
    } catch {
      setError("The worked example could not be loaded.");
    } finally {
      setBusy(null);
    }
  }

  function resetLive() {
    runId.current += 1;
    setMode("live");
    setThread([]);
    setDocuments(null);
    setComplete(false);
    setUserTurns(0);
    setExampleTitle(null);
    setError(configured ? null : "Add ANTHROPIC_API_KEY on the server to start a live interview.");
    setDraft("");
  }

  return (
    <main className="page">
      <header className="masthead">
        <div className="brand">
          <div className="seal" aria-hidden="true">
            Si
          </div>
          <div>
            <p className="kicker">Spec-driven development</p>
            <h1>Spec Interviewer</h1>
          </div>
        </div>
        <p className="credit">
          A demo by <a href="https://github.com/mattk311">Matt Kennedy</a>
        </p>
      </header>
      <p className="lede">
        Answer one question at a time. When the picture is clear, you get a spec, a technical plan, and an ordered
        task list — the same three documents the Claude Code agents in this repo write under <code>specs/</code>.
      </p>
      {configured ? null : (
        <p className="notice" role="status">
          No Anthropic API key is configured, so live interviews are off and nothing here can call the model. Replay
          the Northline Barbers example, which was saved from a full interview. Add <code>ANTHROPIC_API_KEY</code> on
          the server when you want this page to interview for real.
        </p>
      )}

      <div className={documents ? "stage with-docs" : "stage"}>
        <section className="panel chat" aria-label="Interview">
          {mode === "example" ? (
            <div className="banner">
              Replaying {exampleTitle ?? "the worked example"}. No model calls.
              {busy === "replay" ? (
                <button className="quiet" type="button" onClick={skipReplay}>
                  Skip to the documents
                </button>
              ) : null}
            </div>
          ) : null}
          <div className="chat-scroll" ref={listRef}>
            <ol className="messages" aria-live="polite">
              {shown.map((message, index) => (
                <li className={`bubble ${message.role}`} key={`${message.role}-${index}`}>
                  <p className="who">{message.role === "assistant" ? "Interviewer" : "You"}</p>
                  <p className="text">{message.content}</p>
                </li>
              ))}
            </ol>
            {busy === "chat" ? <p className="hint">Thinking about the next question…</p> : null}
            {busy === "generate" ? <p className="hint">Writing the spec, the plan, and the tasks…</p> : null}
            {mode === "live" && thread.length === 0 && configured ? (
              <div className="starters">
                {STARTERS.map((starter) => (
                  <button key={starter} type="button" onClick={() => setDraft(starter)}>
                    {starter}
                  </button>
                ))}
              </div>
            ) : null}
          </div>
          <form
            className="composer"
            onSubmit={(event) => {
              event.preventDefault();
              void send(draft);
            }}
          >
            <label htmlFor={labelId} className="hint">
              Your answer
            </label>
            <textarea
              id={labelId}
              value={draft}
              placeholder={configured ? "What should we specify?" : "Live interviews need an API key. Replay the example instead."}
              disabled={!canType}
              onChange={(event) => setDraft(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter" && !event.shiftKey) {
                  event.preventDefault();
                  void send(draft);
                }
              }}
            />
            <div className="composer-row">
              <p className="meter">
                {mode === "live" ? `Answer ${userTurns} of ${maxUserTurns}` : "Worked example"}
                {complete ? " · Ready to write" : ""}
              </p>
              <div className="actions">
                <button className="quiet" type="button" onClick={() => void replay()} disabled={busy !== null}>
                  Replay example
                </button>
                {mode === "example" ? (
                  <button className="secondary" type="button" onClick={resetLive}>
                    Start a new interview
                  </button>
                ) : null}
                {mode === "live" && thread.some((message) => message.role === "user") ? (
                  <button className="secondary" type="button" onClick={() => void generate()} disabled={busy !== null}>
                    Write the documents
                  </button>
                ) : null}
                <button className="primary" type="submit" disabled={!canType || !draft.trim()}>
                  Send
                </button>
              </div>
            </div>
            {error ? (
              <p className="error" role="alert">
                {error}
              </p>
            ) : (
              <p className="hint">Enter sends. Shift+Enter adds a line.</p>
            )}
            {complete && mode === "live" ? (
              <div className="ready">
                <p>The interview has enough to draft the three documents. You can still add an answer until the cap.</p>
                <button className="primary" type="button" onClick={() => void generate()} disabled={busy !== null}>
                  Write spec, plan, and tasks
                </button>
              </div>
            ) : null}
          </form>
        </section>

        {documents ? (
          <section className="panel docs" aria-label="Generated documents">
            <div className="docs-head">
              <div className="tabs" role="tablist" aria-label="Documents">
                {(
                  [
                    ["spec", "Spec"],
                    ["plan", "Plan"],
                    ["tasks", "Tasks"],
                  ] as const
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    role="tab"
                    aria-selected={tab === key}
                    onClick={() => setTab(key)}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <button className="secondary" type="button" onClick={() => download(`${tab}.md`, documents[tab])}>
                Download {tab}.md
              </button>
            </div>
            <div className="doc-body" role="tabpanel">
              <Markdown text={documents[tab]} />
            </div>
          </section>
        ) : null}
      </div>
      <footer className="footer">
        <p>
          Interviews use <code>{model}</code> on the server, capped at {maxUserTurns} answers and a fixed output budget.
          The prompts are the files under <code>prompts/</code>, shared with the Claude Code skills and subagents.
        </p>
      </footer>
    </main>
  );
}

function download(filename: string, content: string) {
  const blob = new Blob([content], { type: "text/markdown;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

function wait(ms: number) {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}
