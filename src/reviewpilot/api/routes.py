"""Review run and approval endpoints."""

from typing import Any, cast
from uuid import uuid4

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field

from reviewpilot.graph.builder import build_graph
from reviewpilot.graph.state import ReviewState

router = APIRouter()
_runs: dict[str, ReviewState] = {}


class ReviewRequest(BaseModel):
    owner: str = Field(min_length=1)
    repo: str = Field(min_length=1)
    pull_number: int = Field(gt=0)
    diff: str = ""


@router.post("/reviews", status_code=202)
async def start_review(request: ReviewRequest) -> dict[str, Any]:
    run_id = str(uuid4())
    state: ReviewState = {
        "run_id": run_id,
        "owner": request.owner,
        "repo": request.repo,
        "pull_number": request.pull_number,
        "diff": request.diff,
    }
    result = cast(ReviewState, await build_graph().ainvoke(state))
    _runs[run_id] = result
    return {
        "run_id": run_id,
        "status": result.get("status", "pending_approval"),
        "findings": result.get("findings", []),
    }


@router.get("/reviews")
async def list_reviews() -> list[dict[str, Any]]:
    return [
        {"run_id": key, "status": value.get("status", "pending_approval")}
        for key, value in _runs.items()
    ]


@router.get("/reviews/{run_id}")
async def get_review(run_id: str) -> dict[str, Any]:
    if run_id not in _runs:
        raise HTTPException(status_code=404, detail="Review run not found")
    return {"run_id": run_id, **_runs[run_id]}


@router.post("/reviews/{run_id}/approve")
async def approve_review(run_id: str) -> dict[str, Any]:
    if run_id not in _runs:
        raise HTTPException(status_code=404, detail="Review run not found")
    state: ReviewState = {**_runs[run_id], "approved": True}
    result = cast(ReviewState, await build_graph().ainvoke(state))
    _runs[run_id] = result
    return {"run_id": run_id, "status": result.get("status", "approved")}


@router.post("/reviews/{run_id}/reject")
async def reject_review(run_id: str) -> dict[str, Any]:
    if run_id not in _runs:
        raise HTTPException(status_code=404, detail="Review run not found")
    _runs[run_id] = {**_runs[run_id], "status": "rejected"}
    return {"run_id": run_id, "status": "rejected"}
