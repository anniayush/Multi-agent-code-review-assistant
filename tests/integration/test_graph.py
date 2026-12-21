import pytest

from reviewpilot.graph.builder import build_graph


@pytest.mark.asyncio
async def test_graph_pauses_for_approval() -> None:
    result = await build_graph().ainvoke({"diff": "", "findings": []})
    assert result["status"] == "pending_approval"
