"""Choose reviewer specialties based on changed files and diff contents."""

from reviewpilot.graph.state import ReviewState


def supervisor(state: ReviewState) -> dict[str, list[str]]:
    diff = state.get("diff", "").lower()
    reviewers = ["style", "tests"]
    if any(term in diff for term in ("password", "secret", "token", "subprocess", "eval(")):
        reviewers.append("security")
    elif any(path in diff for path in ("auth", "config", "api/", "security")):
        reviewers.append("security")
    return {"reviewers": reviewers}
