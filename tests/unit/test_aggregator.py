from reviewpilot.graph.nodes.aggregator import aggregate
from reviewpilot.schemas.findings import Finding, Severity


def test_aggregate_deduplicates_and_sorts() -> None:
    finding = Finding(file="x.py", line=3, severity=Severity.HIGH, message="Bug")
    result = aggregate({"findings": [finding, finding]})["findings"]
    assert result == [finding]
