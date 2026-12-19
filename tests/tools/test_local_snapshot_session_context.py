"""Exercise live turn identity through the real, persistent bash snapshot."""

from concurrent.futures import ThreadPoolExecutor
import json
from pathlib import Path
import shlex
import sys

import pytest

import gateway.session_context as sc
from tools.environments.local import LocalEnvironment


@pytest.fixture
def terminal(tmp_path, monkeypatch):
    variables = [*sc._VAR_MAP.values(), sc._SESSION_ASYNC_DELIVERY]
    saved_context = {var: var.get() for var in variables}
    saved_engaged = sc._session_context_engaged
    monkeypatch.setenv("HERMES_HOME", str(tmp_path / "hermes"))
    monkeypatch.setattr("tools.environments.local._resolve_shell_init_files", lambda: [])
    sc.set_session_vars(platform="telegram", chat_id="test-chat", message_id="first-turn")
    env = LocalEnvironment(cwd=str(tmp_path))
    try:
        assert env._snapshot_ready
        yield env
    finally:
        env.cleanup()
        for var, value in saved_context.items():
            var.set(value)
        sc._session_context_engaged = saved_engaged


def read_identity(terminal):
    script = "import os,json; print(json.dumps({k:v for k,v in os.environ.items() if k.startswith('HERMES_SESSION_')}))"
    result = terminal.execute(f"{shlex.quote(sys.executable)} -c {shlex.quote(script)}")
    assert result["returncode"] == 0, result
    return json.loads(result["output"])


def test_reused_snapshot_observes_current_turn_message_id(terminal):
    assert read_identity(terminal)["HERMES_SESSION_MESSAGE_ID"] == "first-turn"
    sc.set_session_vars(platform="telegram", chat_id="test-chat", message_id="second-turn")
    assert read_identity(terminal)["HERMES_SESSION_MESSAGE_ID"] == "second-turn"


def test_cleared_context_cannot_resurrect_snapshot_identity(terminal):
    sc.clear_session_vars([])
    identity = read_identity(terminal)
    assert identity.get("HERMES_SESSION_MESSAGE_ID", "") == ""
    assert identity.get("HERMES_SESSION_CHAT_ID", "") == ""


def test_unbound_engaged_context_strips_snapshot_identity(terminal):
    sc.reset_session_vars()
    identity = read_identity(terminal)
    assert "HERMES_SESSION_MESSAGE_ID" not in identity
    assert "HERMES_SESSION_CHAT_ID" not in identity


def test_live_identity_does_not_break_normal_export_persistence(terminal):
    assert terminal.execute("export USER_WORKFLOW_MARKER=preserved")["returncode"] == 0
    sc.set_session_vars(platform="telegram", chat_id="test-chat", message_id="new-turn")
    result = terminal.execute('printf "%s" "$USER_WORKFLOW_MARKER"')
    assert result == {"output": "preserved", "returncode": 0}
    assert read_identity(terminal)["HERMES_SESSION_MESSAGE_ID"] == "new-turn"


def test_live_context_values_are_shell_quoted(terminal):
    name = "John's $(touch should-not-exist); `touch also-not-created`\nname"
    sc.set_session_vars(platform="telegram", chat_id="test-chat", user_name=name)
    assert read_identity(terminal)["HERMES_SESSION_USER_NAME"] == name
    assert not (Path(terminal.cwd) / "should-not-exist").exists()
    assert not (Path(terminal.cwd) / "also-not-created").exists()


def test_concurrent_turns_keep_their_own_message_identity(terminal):
    from threading import Barrier

    ready = Barrier(2)

    def run_turn(message_id):
        sc.set_session_vars(platform="telegram", chat_id="test-chat", message_id=message_id)
        ready.wait(timeout=10)
        return read_identity(terminal)["HERMES_SESSION_MESSAGE_ID"]

    with ThreadPoolExecutor(max_workers=2) as pool:
        first = pool.submit(run_turn, "concurrent-first")
        second = pool.submit(run_turn, "concurrent-second")
        assert first.result(timeout=15) == "concurrent-first"
        assert second.result(timeout=15) == "concurrent-second"
