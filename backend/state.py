"""
In-memory session store (single user).
For persistence across restarts, we also write to conference_file.json.
"""
import json
import os

SESSION_FILE = "conference_file.json"

_session = {}


def get_session() -> dict:
    global _session
    if not _session and os.path.exists(SESSION_FILE):
        with open(SESSION_FILE, "r") as f:
            _session = json.load(f)
    return _session


def set_session(data: dict):
    global _session
    _session = data
    with open(SESSION_FILE, "w") as f:
        json.dump(data, f, indent=4)


def append_log(entry: str):
    sess = get_session()
    sess.setdefault("log", []).append(entry)
    set_session(sess)
