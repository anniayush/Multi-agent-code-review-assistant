"""FastAPI entry point."""

from fastapi import FastAPI

from reviewpilot.api.routes import router
from reviewpilot.api.webhooks import router as webhook_router

app = FastAPI(
    title="ReviewPilot", version="0.1.0", description="Multi-agent pull request review assistant"
)
app.include_router(router, prefix="/api")
app.include_router(webhook_router, prefix="/api")


@app.get("/health")
async def health() -> dict[str, str]:
    return {"status": "ok"}
