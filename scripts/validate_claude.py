#!/usr/bin/env python3
"""Validate Claude Code config shape and the spec section hook.

Run from the repository root: python3 scripts/validate_claude.py
"""

from __future__ import annotations

import json
import os
import re
import subprocess
import sys
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
HOOK = ROOT / ".claude" / "hooks" / "validate_spec.py"
LOG_HOOK = ROOT / ".claude" / "hooks" / "log_progress.py"

AGENTS = {
    "interviewer": {"model": "haiku", "color": "cyan"},
    "spec-writer": {"model": "sonnet", "color": "green"},
    "architect": {"model": "sonnet", "color": "blue"},
    "spec-reviewer": {"model": "haiku", "color": "orange"},
}

COMMANDS = ["discover.md", "plan.md", "tasks.md", "review-spec.md"]
SKILLS = ["spec-templates", "spec-quality"]
COLORS = {"red", "blue", "green", "yellow", "purple", "orange", "pink", "cyan"}
MODELS = {"sonnet", "opus", "haiku", "fable", "inherit"}


def fail(message: str) -> None:
    print(f"FAIL {message}", file=sys.stderr)
    sys.exit(1)


def frontmatter(path: Path) -> str:
    text = path.read_text(encoding="utf-8")
    if not text.startswith("---\n"):
        fail(f"{path.relative_to(ROOT)} must start with YAML frontmatter")
    end = text.find("\n---\n", 4)
    if end < 0:
        fail(f"{path.relative_to(ROOT)} frontmatter does not close")
    return text[4:end]


def field(fm: str, key: str) -> str | None:
    match = re.search(rf"(?m)^{re.escape(key)}:\s*(.+?)\s*$", fm)
    if not match:
        return None
    return match.group(1).strip().strip('"').strip("'")


def require_field(path: Path, fm: str, key: str) -> str:
    value = field(fm, key)
    if not value:
        fail(f"{path.relative_to(ROOT)} is missing {key}")
    return value or ""


def check_agents() -> None:
    directory = ROOT / ".claude" / "agents"
    seen: set[str] = set()
    for path in sorted(directory.glob("*.md")):
        fm = frontmatter(path)
        name = require_field(path, fm, "name")
        require_field(path, fm, "description")
        if ":" in name or name.startswith("-") or len(name) > 256:
            fail(f"invalid agent name {name}")
        seen.add(name)
        expected = AGENTS.get(name)
        if expected is None:
            fail(f"unexpected agent {name}")
        model = field(fm, "model")
        if model not in MODELS:
            fail(f"{name} model {model!r} is not a documented alias")
        color = field(fm, "color")
        if color not in COLORS:
            fail(f"{name} color {color!r} is not in the documented set")
        if model != expected["model"] or color != expected["color"]:
            fail(f"{name} drifted from the expected model or color")
    missing = set(AGENTS) - seen
    if missing:
        fail(f"missing agents: {sorted(missing)}")


def check_commands() -> None:
    directory = ROOT / ".claude" / "commands"
    for name in COMMANDS:
        path = directory / name
        fm = frontmatter(path)
        require_field(path, fm, "description")
        if field(fm, "disable-model-invocation") != "true":
            fail(f"{name} must set disable-model-invocation: true")
        if re.search(r"(?m)^name:", fm) or re.search(r"(?m)^paths:", fm):
            fail(f"{name} uses a frontmatter field commands do not accept")


def check_skills() -> None:
    for name in SKILLS:
        path = ROOT / ".claude" / "skills" / name / "SKILL.md"
        fm = frontmatter(path)
        skill_name = require_field(path, fm, "name")
        require_field(path, fm, "description")
        if skill_name != name:
            fail(f"{path} name is {skill_name}, directory is {name}")


def check_settings() -> None:
    settings = json.loads((ROOT / ".claude" / "settings.json").read_text(encoding="utf-8"))
    groups = settings.get("hooks", {}).get("PostToolUse")
    if not isinstance(groups, list) or not groups:
        fail("settings.json needs a PostToolUse hook group")
    commands: list[str] = []
    for group in groups:
        matcher = group.get("matcher")
        if matcher != "Write|Edit":
            fail(f"unexpected matcher {matcher}")
        for hook in group.get("hooks", []):
            if hook.get("type") != "command":
                fail("hook type must be command")
            command = hook.get("command", "")
            if "python3" not in command or "${CLAUDE_PROJECT_DIR}" not in command:
                fail(f"hook command should call python3 via CLAUDE_PROJECT_DIR: {command}")
            if not hook.get("if", "").startswith(("Write(specs/", "Edit(specs/")):
                fail("spec hooks should be filtered to specs/")
            commands.append(command)
    joined = "\n".join(commands)
    if "validate_spec.py" not in joined or "log_progress.py" not in joined:
        fail("settings must run both the section check and the progress log")


def run_hook(script: Path, payload: dict | None, extra_env: dict[str, str], args: list[str] | None = None) -> subprocess.CompletedProcess[str]:
    env = os.environ.copy()
    env["CLAUDE_PROJECT_DIR"] = str(ROOT)
    env.update(extra_env)
    return subprocess.run(
        [sys.executable, str(script), *(args or [])],
        input=None if payload is None else json.dumps(payload),
        text=True,
        capture_output=True,
        env=env,
        cwd=ROOT,
        check=False,
    )


def check_hooks() -> None:
    for name in ("spec.md", "plan.md", "tasks.md"):
        result = run_hook(HOOK, None, {}, ["--file", f"specs/appointment-booking/{name}"])
        if result.returncode != 0:
            fail(f"worked example {name} failed the section check\n{result.stderr}")

    with tempfile.TemporaryDirectory() as tmp:
        spec = Path(tmp) / "specs" / "broken" / "spec.md"
        spec.parent.mkdir(parents=True)
        spec.write_text("# Broken\n\n## Problem\n\nA gap.\n", encoding="utf-8")
        event = {
            "hook_event_name": "PostToolUse",
            "tool_name": "Write",
            "session_id": "test-session",
            "tool_input": {"file_path": str(spec)},
        }
        result = run_hook(HOOK, event, {})
        if result.returncode != 2:
            fail(f"incomplete spec should exit 2, got {result.returncode}\n{result.stdout}\n{result.stderr}")
        try:
            payload = json.loads(result.stdout)
        except json.JSONDecodeError:
            fail(f"hook stdout was not JSON:\n{result.stdout}")
        if payload.get("decision") != "block" or "Open questions" not in payload.get("reason", ""):
            fail(f"unexpected block payload: {payload}")
        context = payload.get("hookSpecificOutput", {})
        if context.get("hookEventName") != "PostToolUse" or "additionalContext" not in context:
            fail(f"missing PostToolUse additionalContext: {payload}")

        good = run_hook(
            HOOK,
            {
                "hook_event_name": "PostToolUse",
                "tool_name": "Edit",
                "tool_input": {"file_path": str(ROOT / "specs" / "appointment-booking" / "spec.md")},
            },
            {},
        )
        if good.returncode != 0:
            fail(f"good spec hook failed\n{good.stdout}\n{good.stderr}")
        good_payload = json.loads(good.stdout)
        if "decision" in good_payload:
            fail(f"passing spec should not block: {good_payload}")

        ignored = run_hook(
            HOOK,
            {"tool_name": "Write", "tool_input": {"file_path": str(ROOT / "README.md")}},
            {},
        )
        if ignored.returncode != 0 or ignored.stdout.strip():
            fail("non-spec writes should be ignored with no stdout")

        log_file = Path(tmp) / "progress.log"
        logged = run_hook(
            LOG_HOOK,
            {
                "tool_name": "Write",
                "session_id": "test-session",
                "agent_type": "spec-writer",
                "tool_input": {"file_path": str(ROOT / "specs" / "appointment-booking" / "tasks.md")},
            },
            {"SPEC_PROGRESS_LOG": str(log_file)},
        )
        if logged.returncode != 0 or logged.stdout.strip():
            fail(f"progress log should stay quiet\n{logged.stdout}\n{logged.stderr}")
        line = log_file.read_text(encoding="utf-8")
        if "test-session" not in line or "tasks.md" not in line or "spec-writer" not in line:
            fail(f"progress log line was incomplete: {line}")


def check_prompts() -> None:
    required = [
        "prompts/interviewer.md",
        "prompts/spec-writer.md",
        "prompts/architect.md",
        "prompts/rubric.md",
        "prompts/generate.md",
        "prompts/templates/spec.md",
        "prompts/templates/plan.md",
        "prompts/templates/tasks.md",
        "prompts/required-sections.json",
        "CLAUDE.md",
    ]
    for relative in required:
        if not (ROOT / relative).is_file():
            fail(f"missing {relative}")
    rules = json.loads((ROOT / "prompts" / "required-sections.json").read_text(encoding="utf-8"))
    for name in ("spec.md", "plan.md", "tasks.md"):
        if name not in rules or not rules[name].get("sections"):
            fail(f"required-sections.json missing {name}")


def main() -> None:
    check_prompts()
    check_agents()
    check_commands()
    check_skills()
    check_settings()
    check_hooks()
    print("Claude config and spec hooks passed.")


if __name__ == "__main__":
    main()
