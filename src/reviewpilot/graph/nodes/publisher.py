"""Publish an approved review as a single readable GitHub comment."""

from reviewpilot.graph.state import ReviewState


async def publisher(state: ReviewState) -> dict[str, str]:
    return {"status": "published" if state.get("approved") else "pending_approval"}
