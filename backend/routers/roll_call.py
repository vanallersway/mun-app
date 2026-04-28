from fastapi import APIRouter
from pydantic import BaseModel
from typing import Dict
from math import ceil
from datetime import datetime
from state import append_log

router = APIRouter()


def timestamp():
    return datetime.now().strftime("%H:%M")


class RollCallPayload(BaseModel):
    statuses: Dict[str, str]  # country -> "Present" | "P&V" | "Absent"


@router.post("/submit")
def submit_roll_call(payload: RollCallPayload):
    present = [c for c, s in payload.statuses.items() if s == "Present"]
    present_voting = [c for c, s in payload.statuses.items() if s == "P&V"]

    total_voting = len(present_voting)
    majority = ceil(total_voting / 2)
    supermajority = ceil(2 * total_voting / 3)

    entry = (
        f"[{timestamp()}] Roll Call Complete — "
        f"Present: {', '.join(present) or 'none'}, "
        f"Present & Voting: {', '.join(present_voting) or 'none'}, "
        f"Majority: {majority}, Supermajority: {supermajority}"
    )
    append_log(entry)

    return {
        "present": present,
        "present_voting": present_voting,
        "majority": majority,
        "supermajority": supermajority,
        "entry": entry,
    }
