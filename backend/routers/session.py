from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import Any
from state import get_session, set_session, append_log

router = APIRouter()


@router.get("/")
def get_session_data():
    sess = get_session()
    if not sess:
        raise HTTPException(status_code=404, detail="No active session")
    return sess


@router.post("/log")
def add_log_entry(payload: dict):
    entry = payload.get("entry", "")
    if entry:
        append_log(entry)
    return {"ok": True}


@router.patch("/debate")
def set_debate_state(payload: dict):
    sess = get_session()
    sess["debate_open"] = payload.get("open", False)
    set_session(sess)
    return {"ok": True, "debate_open": sess["debate_open"]}
