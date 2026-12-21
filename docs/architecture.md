# Architecture

```mermaid
flowchart LR
  Hook["GitHub webhook"] --> API["FastAPI"]
  API --> Fetch["Fetch PR context"]
  Fetch --> Supervisor["LangGraph supervisor"]
  Supervisor --> Security["Security reviewer"]
  Supervisor --> Style["Style reviewer"]
  Supervisor --> Tests["Test reviewer"]
  Security --> Aggregate["Deduplicate and rank"]
  Style --> Aggregate
  Tests --> Aggregate
  Aggregate --> Approval["Human approval"]
  Approval -->|"approved"| Publish["GitHub comment"]
```

Reviewers can run concurrently when multiple specialties are selected. The current baseline uses deterministic local heuristics and keeps provider integration behind a small `Reviewer` protocol.
