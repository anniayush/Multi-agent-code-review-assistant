"""Test coverage reviewer node."""

from reviewpilot.graph.state import ReviewState
from reviewpilot.schemas.findings import Finding


def tests(state: ReviewState) -> dict[str, list[Finding]]:
    return {"findings": []}
