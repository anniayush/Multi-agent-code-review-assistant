"""Provider-neutral reviewer interface with a deterministic local default."""

from typing import Protocol

from reviewpilot.schemas.findings import Finding


class Reviewer(Protocol):
    async def review(self, specialty: str, diff: str) -> list[Finding]: ...


class MockReviewer:
    async def review(self, specialty: str, diff: str) -> list[Finding]:
        """No-network implementation for local runs and integration tests."""
        del specialty, diff
        return []
