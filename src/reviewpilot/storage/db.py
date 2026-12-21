"""Minimal SQLite run store; replace with SQLAlchemy for multi-process deployments."""

import json
import sqlite3
from pathlib import Path
from typing import Any, cast


class RunStore:
    def __init__(self, path: str = "reviewpilot.db") -> None:
        self.path = Path(path)
        with self._connect() as connection:
            connection.execute(
                "CREATE TABLE IF NOT EXISTS runs (run_id TEXT PRIMARY KEY, state TEXT NOT NULL)"
            )

    def _connect(self) -> sqlite3.Connection:
        return sqlite3.connect(self.path)

    def save(self, run_id: str, state: dict[str, Any]) -> None:
        with self._connect() as connection:
            connection.execute(
                "INSERT OR REPLACE INTO runs VALUES (?, ?)",
                (run_id, json.dumps(state, default=str)),
            )

    def get(self, run_id: str) -> dict[str, Any] | None:
        with self._connect() as connection:
            row = connection.execute(
                "SELECT state FROM runs WHERE run_id = ?", (run_id,)
            ).fetchone()
        return cast(dict[str, Any], json.loads(row[0])) if row else None
