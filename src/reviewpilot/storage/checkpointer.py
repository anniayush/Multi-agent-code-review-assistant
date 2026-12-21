"""LangGraph checkpointer factory."""

from langgraph.checkpoint.memory import MemorySaver


def create_checkpointer() -> MemorySaver:
    """In-memory checkpoints suit local demos; production can substitute PostgresSaver."""
    return MemorySaver()
