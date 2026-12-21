"""Approval gate. API callers set approved before resuming a paused run."""

from reviewpilot.graph.state import ReviewState


def human_approval(state: ReviewState) -> dict[str, str]:
    return {"status": "approved" if state.get("approved", False) else "pending_approval"}
