from fastapi import APIRouter
from pydantic import BaseModel
from typing import List, Optional
from math import ceil
from datetime import datetime
from state import get_session, append_log

router = APIRouter()


def timestamp():
    return datetime.now().strftime("%H:%M")


def calculate_vote_result(votes_for: int, votes_against: int) -> str:
    total = votes_for + votes_against
    if total == 0:
        return "FAILED (No votes)"
    majority = ceil(total / 2)
    supermajority = ceil(2 * total / 3)
    if votes_for >= supermajority:
        return "PASSED (Supermajority)"
    elif votes_for >= majority:
        return "PASSED (Majority)"
    return "FAILED"


class OpenDebateVote(BaseModel):
    proposer: str
    votes_for: int
    votes_against: int
    votes_abstain: int


class CloseDebateRequest(BaseModel):
    proposer: str


class MotionVote(BaseModel):
    motion_type: str
    proposer: str
    topic: str
    total_time: float   # minutes
    speaker_time: float # minutes
    votes_for: int
    votes_against: int
    votes_abstain: int


class FloorMotionsPayload(BaseModel):
    motions: List[MotionVote]


@router.post("/open-debate")
def open_debate(payload: OpenDebateVote):
    result = calculate_vote_result(payload.votes_for, payload.votes_against)
    entry = (
        f"[{timestamp()}] Motion: Motion to Open Debate — Proposed by {payload.proposer} — {result} "
        f"(For: {payload.votes_for} / Against: {payload.votes_against} / Abstain: {payload.votes_abstain})"
    )
    append_log(entry)
    passed = "PASSED" in result
    if passed:
        from state import get_session, set_session
        sess = get_session()
        sess["debate_open"] = True
        set_session(sess)
    return {"result": result, "passed": passed, "entry": entry}


@router.post("/close-debate")
def close_debate(payload: CloseDebateRequest):
    entry = f"[{timestamp()}] Motion Proposed: Motion to Close Debate — Proposed by {payload.proposer}"
    append_log(entry)
    from state import get_session, set_session
    sess = get_session()
    sess["debate_open"] = False
    set_session(sess)
    return {"entry": entry}


@router.post("/floor/submit")
def submit_floor_motions(payload: FloorMotionsPayload):
    """
    Sort motions by disruption score, return ordered list.
    Client will iterate and vote on each.
    """
    motion_type_weights = {
        "Open Primary Speakers List": 2,
        "Set Agenda": 1,
        "Moderated Caucus": 2,
        "Unmoderated Caucus": 2,
        "Custom Motion": 0,
    }

    scored = []
    for m in payload.motions:
        weight = motion_type_weights.get(m.motion_type, 1)
        score = weight * 10 + m.total_time - m.speaker_time
        scored.append({**m.dict(), "disruption_score": score})

    scored.sort(key=lambda x: x["disruption_score"], reverse=True)
    return {"motions": scored}


@router.post("/floor/vote")
def vote_on_motion(payload: MotionVote):
    result = calculate_vote_result(payload.votes_for, payload.votes_against)
    entry = (
        f"[{timestamp()}] Floor Motion: {payload.motion_type} — Proposed by {payload.proposer} "
        f"— Topic: {payload.topic} — {result} "
        f"(For: {payload.votes_for} / Against: {payload.votes_against} / Abstain: {payload.votes_abstain})"
    )
    append_log(entry)
    return {"result": result, "passed": "PASSED" in result, "entry": entry}


@router.post("/log-speaker")
def log_speaker(payload: dict):
    speaker = payload.get("speaker", "")
    spoke_sec = payload.get("spoke_sec", 0)
    motion_type = payload.get("motion_type", "")
    entry = f"[{timestamp()}] Speaker: {speaker} — Spoke for {spoke_sec} sec (Motion: {motion_type})"
    append_log(entry)
    return {"ok": True, "entry": entry}


@router.post("/log-motion-end")
def log_motion_end(payload: dict):
    motion_type = payload.get("motion_type", "")
    topic = payload.get("topic", "")
    entry = f"[{timestamp()}] Motion ended: {motion_type} — Topic: {topic}"
    append_log(entry)
    return {"ok": True, "entry": entry}
