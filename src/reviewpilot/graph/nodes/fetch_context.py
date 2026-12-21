"""Fetch pull request context."""

from typing import Any

from reviewpilot.github.client import GitHubClient
from reviewpilot.graph.state import ReviewState


async def fetch_context(state: ReviewState, client: GitHubClient | None = None) -> dict[str, Any]:
    if client is None:
        return {"pr": {"title": "Local review", "body": ""}, "diff": state.get("diff", "")}
    owner, repo, number = state["owner"], state["repo"], state["pull_number"]
    pr, diff = (
        await client.get_pull_request(owner, repo, number),
        await client.get_diff(owner, repo, number),
    )
    return {"pr": pr, "diff": diff}
