#!/usr/bin/env python3
"""PostToolUse hook: append a line when a spec artifact is written.

The log is .claude/logs/progress.log unless SPEC_PROGRESS_LOG is set.
Stdout stays empty and the exit code stays 0 so this hook never blocks.
"""

from __future__ import annotations

import json
import os
import sys
from datetime import datetime, timezone
from pathlib import Path

from validate_spec import artifact_name, project_root


def log_path() -> Path:
    override = os.environ.get("SPEC_PROGRESS_LOG", "").strip()
    if override:
        return Path(override)
    return project_root() / ".claude" / "logs" / "progress.log"


def path_from_event(event: dict) -> str:
    tool_input = event.get("tool_input")
    if isinstance(tool_input, dict):
        for key in ("file_path", "path"):
            value = tool_input.get(key)
            if isinstance(value, str) and value.strip():
                return value
    tool_response = event.get("tool_response")
    if isinstance(tool_response, dict):
        for key in ("filePath", "file_path"):
            value = tool_response.get(key)
            if isinstance(value, str) and value.strip():
                return value
    return ""


def main() -> int:
    raw = sys.stdin.read()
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
    destination = log_path()
    destination.parent.mkdir(parents=True, exist_ok=True)
    stamp = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    session = event.get("session_id") or "-"
    tool = event.get("tool_name") or "-"
    agent = event.get("agent_type") or "-"
    line = f"{stamp}\tsession={session}\tagent={agent}\ttool={tool}\tfile={file_path}\n"
    with destination.open("a", encoding="utf-8") as handle:
        handle.write(line)
    return 0


if __name__ == "__main__":
    try:
        sys.exit(main())
    except BrokenPipeError:
        sys.exit(0)
    except Exception:
        # Progress logging is observational. A failure here must not block the write.
        sys.exit(0)
