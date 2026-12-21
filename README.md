# ReviewPilot

Multi-agent pull request review assistant built with **FastAPI** and **LangGraph**. It routes changed code through focused security, style, and test reviewers, consolidates findings, then waits for a human approval decision before publishing.

## Architecture

```mermaid
flowchart LR
  GH[GitHub PR / webhook] --> API[FastAPI]
  API --> S[Supervisor]
  S --> Sec[Security]
  S --> Sty[Style]
  S --> T[Test coverage]
  Sec --> A[Aggregate and rank]
  Sty --> A
  T --> A
  A --> H[Human approval]
  H -->|approve| P[Publisher]
```

## Quick start

Python 3.11 or newer and Node.js 18 or newer are required. On macOS, install Python 3.12 with Homebrew if needed:

```bash
brew install python@3.12
"$(brew --prefix python@3.12)/bin/python3.12" --version
"$(brew --prefix python@3.12)/bin/python3.12" -m venv .venv
source .venv/bin/activate
python3 --version
python3 -m pip install -r requirements.txt
python3 -m pip install -e '.[dev]'
cp .env.example .env
npm --prefix frontend install
npm run dev
```

If `python3 --version` inside the activated environment is below 3.11, remove that environment and create it with a Python 3.11+ executable. For example, after installing Python 3.12, use the full `python3.12` path shown above.

`npm run dev` starts the React app at `http://127.0.0.1:5187`, the FastAPI review API at `http://127.0.0.1:8000`, and the Node.js auth API at `http://127.0.0.1:8001`, under Nodemon. Nodemon watches the server and backend source; edits restart the development processes. Open the frontend URL to create an account or sign in, submit a diff, view findings, approve or reject a review, or select **How it works** in the sidebar to explore the review pipeline. The Node auth service hashes passwords with scrypt and stores local user records in the ignored `backend/data/users.json` file. It is intended for local development and keeps sessions in memory, so active sessions end when the service restarts. Use the theme button to switch between light and dark appearance. Keep the command running; press Ctrl+C to stop the services. To run only the Python backend, use `python3 -m uvicorn reviewpilot.api.main:app --reload` in the activated virtual environment; to run only auth, use `npm run dev:auth`.

Open `http://localhost:8000/docs`. Start a local diff review with `POST /api/reviews`, inspect findings, and use the approve or reject route. GitHub webhook requests require a configured `GITHUB_WEBHOOK_SECRET` and a valid `X-Hub-Signature-256` header.

Docker Compose is available with `docker compose up --build`. The included demo API stores runs in process memory; the SQLite and checkpointer modules are extension points, and the Compose Postgres service is ready for a durable adapter.

## Demo

The repository currently has no recorded demo capture. A GIF can be added here after running the API and capturing the Swagger flow.

## Evaluation snapshot

| System | Cases | Precision | Recall | Latency | Cost |
|---|---:|---:|---:|---:|---:|
| ReviewPilot (starter) | 0 | N/A | N/A | N/A | $0.00 |
| Single-call baseline | 0 | N/A | N/A | N/A | $0.00 |

The evaluation harness is `evals/run_eval.py`; metrics stay blank until a labeled dataset is supplied. No performance claims are made by this starter.

## Limitations

- The built-in style and test reviewers return no findings. Security detection is a narrow credential heuristic.
- The default provider is a no-network mock; configure a provider implementation before expecting LLM review.
- Runs are held in process memory, so the API is not durable or multi-worker safe yet.
- GitHub comment publishing and webhook-to-review dispatch need deployment-specific credentials and policy wiring.
- Findings should be reviewed by a person before publication.

See [docs/architecture.md](docs/architecture.md) and [docs/design-decisions.md](docs/design-decisions.md).
