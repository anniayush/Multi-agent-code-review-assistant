"""Basic style reviewer node."""

from reviewpilot.graph.state import ReviewState
from reviewpilot.schemas.findings import Finding


def style(state: ReviewState) -> dict[str, list[Finding]]:
    return {"findings": []}
