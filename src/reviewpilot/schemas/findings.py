"""Structured review findings shared by reviewers, API, and publisher."""

from enum import StrEnum

from pydantic import BaseModel, Field, field_validator


class Severity(StrEnum):
    LOW = "low"
    MEDIUM = "medium"
    HIGH = "high"
    CRITICAL = "critical"


class Finding(BaseModel):
    file: str = Field(min_length=1)
    line: int = Field(ge=1)
    severity: Severity
    message: str = Field(min_length=1)
    suggestion: str = ""
    category: str = "general"
    reviewer: str = ""

    @field_validator("file")
    @classmethod
    def normalize_path(cls, value: str) -> str:
        return value.removeprefix("./")
