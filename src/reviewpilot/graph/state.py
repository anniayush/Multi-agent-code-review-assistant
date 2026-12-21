"""Typed state passed between graph nodes."""

from typing import Annotated, Any, TypedDict

from reviewpilot.schemas.findings import Finding


def merge_findings(left: list[Finding], right: list[Finding]) -> list[Finding]:
    """Merge parallel reviewer updates while keeping stable, duplicate-free findings."""
    merged: dict[tuple[str, int, str], Finding] = {}
    for finding in [*left, *right]:
        merged.setdefault((finding.file, finding.line, finding.message.casefold()), finding)
    return list(merged.values())


class ReviewState(TypedDict, total=False):
    run_id: str
    owner: str
    repo: str
    pull_number: int
    pr: dict[str, Any]
    diff: str
    reviewers: list[str]
    findings: Annotated[list[Finding], merge_findings]
    status: str
    approved: bool
    error: str
