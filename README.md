# ReviewPilot

ReviewPilot is a local-first code review assistant with a React interface, a FastAPI review API, and a small Node.js authentication service. Submit a pull request diff, inspect the findings, and decide whether to approve or reject the review.

> **Project status:** this is a development starter, not a production review service. The security reviewer uses a narrow heuristic; the style and test reviewers currently return no findings. The default LLM provider is a no-network mock, and publishing does not yet create a GitHub comment.

## What it does

- Accepts a repository name, pull request number, and unified diff from the web UI.
- Routes the diff through a LangGraph review workflow.
- Shows findings with severity, location, category, and suggestions.
- Lets a person approve or reject a run.
- Includes a visual **How it works** page that explains the workflow and points to its source files.
- Provides local account registration and sign-in through a separate Node.js service.
- Supports light and dark appearance modes.

## Architecture

```mermaid
flowchart LR
  Browser["React browser UI"] -->|"Vite proxy"| Auth["Node auth API on port 8001"]
  Browser -->|"Vite proxy"| Review["FastAPI review API on port 8000"]
  Review --> Supervisor["Supervisor"]
  Supervisor -->|"always"| Style["Style reviewer"]
  Supervisor -->|"always"| Tests["Test reviewer"]
  Supervisor -->|"when sensitive diff matches"| Security["Security reviewer"]
  Style --> Merge["Aggregate findings"]
  Tests --> Merge
  Security --> Merge
  Merge --> Approval["Human approval"]
  Approval -->|"approved"| Publisher["Publisher"]
  Approval -->|"rejected or pending"| Finish["Finish"]
```

The frontend is served at `http://127.0.0.1:5187`. Vite proxies `/api` and `/health` to FastAPI on port `8000`, and `/auth` to the Node service on port `8001`.

### Review flow

1. `POST /api/reviews` creates a run and passes the submitted diff to the graph.
2. The supervisor always selects style and test review. It adds security review when sensitive terms or paths match.
3. Selected reviewers return findings. The aggregator deduplicates and sorts them by severity.
4. The approval node marks the run as `pending_approval` until the user chooses an action.
5. Approval invokes the graph with `approved=true`; the publisher currently updates the run status but does not post a GitHub comment. Rejection marks the run `rejected`.

## Requirements

- Python 3.11 or newer
- Node.js 20.19+ or 22.12+ (required by the installed Vite version)
- npm

## Quick start

Run these commands from the project root:

```bash
# Create and activate the Python environment
python3.12 -m venv .venv
source .venv/bin/activate

# Install Python dependencies and this project
python -m pip install --upgrade pip
python -m pip install -r requirements.txt
python -m pip install -e .

# Install the root Nodemon dependency and frontend dependencies
npm install
npm --prefix frontend install

# Create local configuration
cp .env.example .env

# Start the frontend, review API, and auth API
npm run dev
```

Open **http://127.0.0.1:5187**. Choose **Create an account** on the login page, then enter an email and a password of at least eight characters. Keep the terminal running; press `Ctrl+C` to stop the development services.

If `python3.12` is not available, use another Python 3.11+ executable to create `.venv`. Then activate it and verify the version with `python --version` before installing dependencies.

## Environment configuration

The Python API reads `.env` using the settings in `src/reviewpilot/config.py`. See [.env.example](.env.example) for the available values.

| Variable | Purpose | Current behavior |
| --- | --- | --- |
| `APP_ENV` | Environment label | Defaults to `development`. |
| `DATABASE_URL` | Planned durable review storage | Review runs currently stay in process memory. |
| `GITHUB_TOKEN` | GitHub API access | No current review flow uses it to publish comments. |
| `GITHUB_WEBHOOK_SECRET` | Verify GitHub webhook signatures | The webhook endpoint validates the HMAC signature and acknowledges the event; it does not start a review yet. |
| `LLM_PROVIDER` | Reviewer provider selection | Defaults to `mock`; provider integration is an extension point. |
| `LLM_API_KEY`, `LLM_MODEL` | Future LLM provider configuration | Not used by the current mock reviewer. |
| `MIN_SEVERITY` | Intended finding threshold | Defaults to `low`; the aggregator currently uses its default threshold. |
| `AUTO_PUBLISH` | Intended publishing policy | Defaults to `false`; publishing remains a status-only placeholder. |

Do not commit `.env` or real credentials. The Node auth service stores account email addresses and scrypt password hashes in the ignored local file `backend/data/users.json`. Session tokens are kept in memory and are cleared when the auth process restarts.

## API reference

FastAPI's interactive documentation is available at **http://127.0.0.1:8000/docs**.

### Review routes

| Method | Route | Description |
| --- | --- | --- |
| `GET` | `/health` | API health check. |
| `POST` | `/api/reviews` | Start a review using `{ "owner", "repo", "pull_number", "diff" }`. |
| `GET` | `/api/reviews` | List review run IDs and statuses. |
| `GET` | `/api/reviews/{run_id}` | Get a review and its findings. |
| `POST` | `/api/reviews/{run_id}/approve` | Approve a review. |
| `POST` | `/api/reviews/{run_id}/reject` | Reject a review. |
| `POST` | `/api/webhooks/github` | Verify and acknowledge a GitHub webhook. |

Example request:

```bash
curl -X POST http://127.0.0.1:8000/api/reviews \
  -H 'Content-Type: application/json' \
  -d '{
    "owner": "acme",
    "repo": "payments-api",
    "pull_number": 42,
    "diff": "diff --git a/app.py b/app.py\n--- a/app.py\n+++ b/app.py\n@@ -1 +1,2 @@\n value = 1\n+password = \"example-secret\""
  }'
```

### Authentication routes

The frontend calls these through its same-origin `/auth` Vite proxy:

| Method | Route | Description |
| --- | --- | --- |
| `POST` | `/auth/register` | Create an account and start a session. |
| `POST` | `/auth/login` | Verify an account and start a session. |
| `POST` | `/auth/forgot-password` | Request a one-time password reset link. |
| `POST` | `/auth/reset-password` | Set a new password with a valid reset token. |
| `GET` | `/auth/me` | Return the current session user. |
| `POST` | `/auth/logout` | End the current session. |

The Node service uses an HttpOnly, SameSite=Lax session cookie and hashes passwords with Node's built-in scrypt implementation. Reset links expire after 30 minutes and can only be used once. During local development, the reset page link is shown in the login screen after a request. To send reset emails, set `RESEND_API_KEY`, `EMAIL_FROM` to a verified Resend sender, and `APP_URL` to the public frontend origin. The JSON user store and in-memory session map are intended for local development, not multi-process or production deployment.

## Project structure

```text
.
├── backend/                       # Node.js authentication service
│   ├── auth.js                    # Registration, password verification, sessions
│   ├── server.js                  # HTTP routes and cookie handling
│   └── user-store.js              # Local JSON user persistence
├── frontend/
│   ├── index.html                 # Vite HTML entry point
│   ├── vite.config.js             # Dev server and API proxies
│   └── src/
│       ├── App.jsx                # Review UI, navigation, workflow visualizer
│       ├── Login.jsx              # Sign-in and account creation screen
│       ├── auth.js                # Browser API client for Node auth service
│       ├── main.jsx               # React entry point
│       └── styles.css             # Layout, responsive styles, themes
├── src/reviewpilot/
│   ├── api/                       # FastAPI routes and webhook handling
│   ├── graph/                     # LangGraph state, graph, and reviewer nodes
│   ├── github/                    # GitHub client and diff parsing
│   ├── llm/                       # Reviewer interface and prompt files
│   ├── observability/             # Cost and tracing extension points
│   ├── schemas/                   # Pydantic finding models
│   ├── storage/                   # Database and checkpoint extensions
│   └── tools/                     # Static analysis and repository helpers
├── tests/
│   ├── fixtures/                  # Sample diff and webhook payloads
│   ├── integration/               # Graph integration tests
│   └── unit/                      # Parser, aggregator, and webhook tests
├── evals/                         # Evaluation runner and baseline data
├── docs/                          # Architecture and design decisions
├── .env.example                   # Local configuration template
├── nodemon.json                   # Development watch configuration
├── package.json                   # Node development scripts and Nodemon
├── pyproject.toml                 # Python package and tooling configuration
├── requirements.txt               # Python dependencies
└── server.js                      # Starts the Python API, Node auth, and Vite
```

## Development commands

```bash
npm run dev                 # Start all local development services under Nodemon
npm run dev:frontend        # Start only Vite
npm run dev:backend         # Start only FastAPI
npm run dev:auth            # Start only the Node auth service
npm --prefix frontend run build  # Build the frontend for production
```

Nodemon watches the root launcher and backend source files. The Python API also runs Uvicorn's reload watcher.

## Docker

`docker compose up --build` is defined for the Python API and a PostgreSQL service. It does not start the React frontend or Node.js auth service, and the current review API still stores runs in process memory rather than using the configured database. The Compose file loads `.env`, so create it from `.env.example` first.

## Tests and checks

```bash
pytest
ruff check src tests
mypy src/reviewpilot
npm --prefix frontend run build
```

## Known limitations

- The built-in security reviewer detects a narrow hard-coded credential pattern and reports placeholder file and line details.
- The style and test reviewer nodes currently return empty finding lists.
- The mock LLM provider performs no network calls and produces no LLM findings.
- Review runs and approval state are kept in Python process memory; they are lost on restart and are not safe for multiple workers.
- GitHub webhook events are verified and acknowledged, but not dispatched into a review.
- The publisher currently sets a status only; it does not post a GitHub comment.
- The local Node auth store is a JSON file and sessions are memory-only. Use a persistent database, robust session storage, HTTPS, rate limiting, and deployment-specific security controls before exposing authentication publicly.

More detail is available in [docs/architecture.md](docs/architecture.md) and [docs/design-decisions.md](docs/design-decisions.md).
