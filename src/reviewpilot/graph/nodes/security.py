"""Conservative security heuristics; production deployments can inject an LLM reviewer."""

import re

from reviewpilot.graph.state import ReviewState
from reviewpilot.schemas.findings import Finding, Severity


def security(state: ReviewState) -> dict[str, list[Finding]]:
    findings: list[Finding] = []
    for _ in re.finditer(
        r"(?m)^\+[^+].*(?:api[_-]?key|password|secret)\s*[:=]\s*['\"]([^'\"]+)",
        state.get("diff", ""),
        re.I,
    ):
        findings.append(
            Finding(
                file="unknown",
                line=1,
                severity=Severity.CRITICAL,
                category="security",
                reviewer="security",
                message="Possible hard-coded credential in added code.",
                suggestion="Move the credential to a secret manager or environment variable.",
            )
        )
    return {"findings": findings}
