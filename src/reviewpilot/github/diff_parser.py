"""Parse unified diffs into changed line ranges for safe comment placement."""

from dataclasses import dataclass, field


@dataclass
class DiffHunk:
    file: str
    old_start: int
    new_start: int
    added_lines: list[tuple[int, str]] = field(default_factory=list)
    removed_lines: list[tuple[int, str]] = field(default_factory=list)


def parse_unified_diff(diff: str) -> list[DiffHunk]:
    """Return hunks with new-file line numbers for additions and old lines for deletions."""
    hunks: list[DiffHunk] = []
    current_file = ""
    current: DiffHunk | None = None
    old_line = new_line = 0
    for line in diff.splitlines():
        if line.startswith("+++ b/"):
            current_file = line[6:]
        elif line.startswith("@@"):
            import re

            match = re.match(r"@@ -(\d+)(?:,\d+)? \+(\d+)(?:,\d+)? @@", line)
            if match and current_file:
                current = DiffHunk(current_file, int(match.group(1)), int(match.group(2)))
                hunks.append(current)
                old_line, new_line = current.old_start, current.new_start
        elif current is not None and line.startswith("+") and not line.startswith("+++"):
            current.added_lines.append((new_line, line[1:]))
            new_line += 1
        elif current is not None and line.startswith("-") and not line.startswith("---"):
            current.removed_lines.append((old_line, line[1:]))
            old_line += 1
        elif current is not None and line.startswith(" "):
            old_line += 1
            new_line += 1
    return hunks
