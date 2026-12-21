"""Cheap changed-code complexity signal used by reviewer prompts."""


def branching_score(source: str) -> int:
    """Count common branch/loop tokens as a lightweight, non-authoritative signal."""
    tokens = ("if ", "elif ", "for ", "while ", " and ", " or ", "except ")
    return sum(source.count(token) for token in tokens)
