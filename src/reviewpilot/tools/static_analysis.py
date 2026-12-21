"""Optional wrappers for installed static analysis tools."""

import shutil
import subprocess


def run_tool(command: list[str]) -> str:
    """Run an installed analyzer with a bounded timeout; return empty when unavailable."""
    if not command or shutil.which(command[0]) is None:
        return ""
    result = subprocess.run(command, capture_output=True, text=True, timeout=30, check=False)
    return result.stdout + result.stderr
