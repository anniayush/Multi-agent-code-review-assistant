from reviewpilot.github.diff_parser import parse_unified_diff


def test_added_line_numbers_are_new_file_lines() -> None:
    diff = "diff --git a/a.py b/a.py\n--- a/a.py\n+++ b/a.py\n@@ -1,2 +1,3 @@\n old\n+new\n tail\n"
    hunk = parse_unified_diff(diff)[0]
    assert hunk.added_lines == [(2, "new")]


def test_multiple_files_are_separated() -> None:
    diff = (
        "diff --git a/a b/a\n+++ b/a\n@@ -0,0 +1 @@\n+x\n"
        "diff --git a/b b/b\n+++ b/b\n@@ -0,0 +1 @@\n+y\n"
    )
    assert [h.file for h in parse_unified_diff(diff)] == ["a", "b"]
