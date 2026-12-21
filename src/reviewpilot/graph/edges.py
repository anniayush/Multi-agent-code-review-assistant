"""Conditional graph routing."""

from reviewpilot.graph.state import ReviewState


def route_reviewers(state: ReviewState) -> list[str]:
    return state.get("reviewers", [])


def route_approval(state: ReviewState) -> str:
    return "publisher" if state.get("approved", False) else "end"
