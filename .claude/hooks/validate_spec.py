#!/usr/bin/env python3
"""PostToolUse hook: required sections in specs/<slug>/{spec,plan,tasks}.md.

Hook mode reads Claude Code's JSON event on stdin and prints a single JSON
object on stdout. A missing or empty section returns decision "block" and
exits 2 so the model sees the finding. Other files exit 0 with no output.

Manual check, used by the README and by scripts/validate_claude.py:

    python3 .claude/hooks/validate_spec.py --file specs/appointment-booking/spec.md
"""

from __future__ import annotations

import argparse
import json
import os
import re
import sys
from pathlib import Path

HEADING = re.compile(r"^## (.+?)\s*$")
ARTIFACTS = ("spec.md", "plan.md", "tasks.md")


def project_root() -> Path:
    env = os.environ.get("CLAUDE_PROJECT_DIR", "").strip()
    if env:
        return Path(env)
    return Path(__file__).resolve().parents[2]


def rules_path() -> Path:
    override = os.environ.get("SPEC_SECTIONS_FILE", "").strip()
    if override:
        return Path(override)
    return project_root() / "prompts" / "required-sections.json"


def load_rules() -> dict:
    path = rules_path()
    with path.open(encoding="utf-8") as handle:
        data = json.load(handle)
    if not isinstance(data, dict):
        raise ValueError(f"{path} must be a JSON object")
    return data


def artifact_name(file_path: str) -> str | None:
    """Return spec.md, plan.md, or tasks.md when path is specs/<slug>/<file>."""
    if not file_path:
        return None
    path = Path(file_path)
    if path.name not in ARTIFACTS:
        return None
    if path.parent.name == "" or path.parent.name == "specs":
        return None
    if path.parent.parent.name != "specs":
        return None
    return path.name


def section_bodies(text: str) -> dict[str, str]:
    bodies: dict[str, str] = {}
    current: str | None = None
    buf: list[str] = []

    def flush() -> None:
        nonlocal current
        if current is None:
            return
        bodies.setdefault(current, "")
        chunk = "\n".join(buf).strip()
        if bodies[current]:
            bodies[current] = (bodies[current] + "\n" + chunk).strip()
        else:
            bodies[current] = chunk

    for line in text.splitlines():
        match = HEADING.match(line)
        if match:
            flush()
            current = match.group(1).strip()
            buf = []
        elif current is not None:
            buf.append(line)
    flush()
    return bodies


def check_text(name: str, text: str, rules: dict) -> list[str]:
    rule = rules.get(name)
    if not isinstance(rule, dict):
        return [f"No section rules are configured for {name}."]
    sections = rule.get("sections") or []
    bodies = section_bodies(text)
    problems: list[str] = []
    for title in sections:
        if title not in bodies:
            problems.append(f"Missing section '{title}'.")
            continue
        if not bodies[title].strip():
            problems.append(f"Section '{title}' is empty.")
    must = rule.get("sectionMustContain") or {}
    if isinstance(must, dict):
        for title, needles in must.items():
            body = bodies.get(title, "")
            if not isinstance(needles, list):
                continue
            for needle in needles:
                if needle not in body:
                    problems.append(
                        f"Section '{title}' does not contain '{needle}'."
                    )
    return problems


def check_file(path: Path) -> tuple[str | None, list[str]]:
    name = artifact_name(str(path))
    if name is None:
        return None, []
    if not path.is_file():
        return name, [f"The file could not be read: {path}"]
    text = path.read_text(encoding="utf-8")
    return name, check_text(name, text, load_rules())


def display_path(file_path: str) -> str:
    try:
        root = project_root().resolve()
        resolved = Path(file_path).resolve()
        return str(resolved.relative_to(root))
    except (OSError, ValueError):
        return file_path


def hook_payload(file_path: str, problems: list[str]) -> dict:
    shown = display_path(file_path)
    if problems:
        detail = " ".join(problems)
        sentence = f"{shown} failed the section check. {detail}"
        return {
            "decision": "block",
            "reason": sentence,
            "hookSpecificOutput": {
                "hookEventName": "PostToolUse",
                "additionalContext": sentence,
            },
        }
    sentence = (
        f"{shown} includes the required sections and the required phrases "
        "from prompts/required-sections.json."
    )
    return {
        "hookSpecificOutput": {
            "hookEventName": "PostToolUse",
            "additionalContext": sentence,
        }
    }


def path_from_event(event: dict) -> str:
    tool_input = event.get("tool_input")
    if isinstance(tool_input, dict):
        for key in ("file_path", "path"):
            value = tool_input.get(key)
            if isinstance(value, str) and value.strip():
                return value
    tool_response = event.get("tool_response")
    if isinstance(tool_response, dict):
        for key in ("filePath", "file_path", "path"):
            value = tool_response.get(key)
            if isinstance(value, str) and value.strip():
                return value
    return ""


def run_hook(raw: str) -> int:
    try:
        event = json.loads(raw) if raw.strip() else {}
    except json.JSONDecodeError:
        return 0
    if not isinstance(event, dict):
        return 0
    file_path = path_from_event(event)
    name = artifact_name(file_path)
    if name is None:
        return 0
    path = Path(file_path)
    if not path.is_file():
        problems = [f"The file could not be read: {file_path}"]
    else:
        _, problems = check_file(path)
    json.dump(hook_payload(file_path, problems), sys.stdout)
    sys.stdout.write("\n")
    return 2 if problems else 0


def run_file(file_path: str) -> int:
    path = Path(file_path)
    name, problems = check_file(path)
    if name is None:
        print(f"{file_path} is not a specs/<slug> spec, plan, or tasks file.", file=sys.stderr)
        return 2
    if problems:
        print(f"{file_path} failed the section check.", file=sys.stderr)
        for item in problems:
            print(f"- {item}", file=sys.stderr)
        return 2
    print(f"{file_path} passed the section check.")
    return 0


def main() -> int:
    parser = argparse.ArgumentParser(description="Validate spec, plan, and task sections.")
    parser.add_argument("--file", help="Validate this path and print a human-readable result.")
    args = parser.parse_args()
    if args.file:
        return run_file(args.file)
    return run_hook(sys.stdin.read())


if __name__ == "__main__":
    try:
        sys.exit(main())
    except BrokenPipeError:
        sys.exit(0)
    except Exception as exc:  # noqa: BLE001 — a hook must not crash the session
        print(f"Section check could not run: {exc}", file=sys.stderr)
        sys.exit(0)
