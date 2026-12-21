# Design decisions

- **LangGraph:** explicit state and conditional routing make reviewer selection and approval visible and resumable.
- **State shape:** a typed dictionary keeps the graph payload serializable and easy to inspect.
- **Provider boundary:** reviewers implement a small protocol so local/mock and hosted models share the same contract.
- **Approval:** publishing is gated by an explicit approval state. The in-memory demo API is single-process only; durable deployments should pair a persistent run store with a LangGraph Postgres checkpointer.
- **Trade-offs:** the included style and test reviewers are intentionally empty heuristics. They are safe scaffolding, not a substitute for a configured LLM or static analyzer.
