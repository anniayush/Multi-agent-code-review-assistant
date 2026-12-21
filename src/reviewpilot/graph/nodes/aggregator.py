"""Deduplicate findings and apply a severity floor."""

from reviewpilot.graph.state import ReviewState
from reviewpilot.schemas.findings import Finding, Severity

_ORDER = {severity: index for index, severity in enumerate(Severity)}


def aggregate(state: ReviewState, minimum: Severity = Severity.LOW) -> dict[str, list[Finding]]:
    unique: dict[tuple[str, int, str], Finding] = {}
    for finding in state.get("findings", []):
        if _ORDER[finding.severity] >= _ORDER[minimum]:
            key = (finding.file, finding.line, finding.message.casefold())
            unique.setdefault(key, finding)
    return {
        "findings": sorted(unique.values(), key=lambda f: (-_ORDER[f.severity], f.file, f.line))
    }
