"""Simple source search helper, intended to run inside a checked-out repository."""

from pathlib import Path


def search_repository(root: Path, needle: str, limit: int = 20) -> list[tuple[str, int, str]]:
    results: list[tuple[str, int, str]] = []
    for path in root.rglob("*"):
        if not path.is_file() or ".git" in path.parts or len(results) >= limit:
            continue
        try:
            for number, line in enumerate(path.read_text(errors="replace").splitlines(), 1):
                if needle.casefold() in line.casefold():
                    results.append((str(path.relative_to(root)), number, line.strip()))
                    if len(results) >= limit:
                        break
        except OSError:
            continue
    return results
