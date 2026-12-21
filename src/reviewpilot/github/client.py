"""Small GitHub REST client. Network calls are isolated here for easy mocking."""

from typing import Any, cast

import httpx


class GitHubClient:
    def __init__(self, token: str, base_url: str = "https://api.github.com") -> None:
        self.base_url = base_url.rstrip("/")
        self.headers = {
            "Accept": "application/vnd.github+json",
            "X-GitHub-Api-Version": "2022-11-28",
        }
        if token:
            self.headers["Authorization"] = f"Bearer {token}"

    async def get_pull_request(self, owner: str, repo: str, number: int) -> dict[str, Any]:
        async with httpx.AsyncClient(timeout=20) as client:
            response = await client.get(
                f"{self.base_url}/repos/{owner}/{repo}/pulls/{number}", headers=self.headers
            )
            response.raise_for_status()
            return cast(dict[str, Any], response.json())

    async def get_diff(self, owner: str, repo: str, number: int) -> str:
        headers = {**self.headers, "Accept": "application/vnd.github.v3.diff"}
        async with httpx.AsyncClient(timeout=30) as client:
            response = await client.get(
                f"{self.base_url}/repos/{owner}/{repo}/pulls/{number}", headers=headers
            )
            response.raise_for_status()
            return response.text

    async def post_issue_comment(
        self, owner: str, repo: str, number: int, body: str
    ) -> dict[str, Any]:
        async with httpx.AsyncClient(timeout=20) as client:
            response = await client.post(
                f"{self.base_url}/repos/{owner}/{repo}/issues/{number}/comments",
                headers=self.headers,
                json={"body": body},
            )
            response.raise_for_status()
            return cast(dict[str, Any], response.json())
