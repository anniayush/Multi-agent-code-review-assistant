"""Construct a review graph with parallel specialty reviewers."""

from langgraph.graph import END, START, StateGraph
from langgraph.graph.state import CompiledStateGraph

from reviewpilot.graph.edges import route_approval
from reviewpilot.graph.nodes.aggregator import aggregate
from reviewpilot.graph.nodes.human_approval import human_approval
from reviewpilot.graph.nodes.publisher import publisher
from reviewpilot.graph.nodes.security import security
from reviewpilot.graph.nodes.style import style
from reviewpilot.graph.nodes.supervisor import supervisor
from reviewpilot.graph.nodes.tests import tests
from reviewpilot.graph.state import ReviewState


def build_graph() -> CompiledStateGraph[ReviewState, None, ReviewState, ReviewState]:
    """Build and compile the LangGraph workflow."""
    graph = StateGraph(ReviewState)
    graph.add_node("supervisor", supervisor)
    graph.add_node("security", security)
    graph.add_node("style", style)
    graph.add_node("tests", tests)
    graph.add_node("aggregate", aggregate)
    graph.add_node("approval", human_approval)
    graph.add_node("publisher", publisher)
    graph.add_edge(START, "supervisor")
    graph.add_conditional_edges(
        "supervisor",
        lambda s: s["reviewers"],
        {"security": "security", "style": "style", "tests": "tests"},
    )
    graph.add_edge("security", "aggregate")
    graph.add_edge("style", "aggregate")
    graph.add_edge("tests", "aggregate")
    graph.add_edge("aggregate", "approval")
    graph.add_conditional_edges("approval", route_approval, {"publisher": "publisher", "end": END})
    graph.add_edge("publisher", END)
    return graph.compile()
