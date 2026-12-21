"""Tracing setup placeholder. LangSmith can be enabled through its standard environment vars."""


def trace_metadata(run_id: str) -> dict[str, str]:
    return {"run_id": run_id, "service": "reviewpilot"}
