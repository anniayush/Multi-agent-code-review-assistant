"""GitHub webhook intake with HMAC signature verification."""

import hashlib
import hmac

from fastapi import APIRouter, Header, HTTPException, Request

from reviewpilot.config import get_settings

router = APIRouter()


def verify_signature(body: bytes, signature: str | None, secret: str) -> bool:
    if not signature or not signature.startswith("sha256=") or not secret:
        return False
    expected = "sha256=" + hmac.new(secret.encode(), body, hashlib.sha256).hexdigest()
    return hmac.compare_digest(expected, signature)


@router.post("/webhooks/github")
async def github_webhook(
    request: Request,
    x_hub_signature_256: str | None = Header(default=None),
    x_github_event: str = Header(default=""),
) -> dict[str, str]:
    body = await request.body()
    if not verify_signature(body, x_hub_signature_256, get_settings().github_webhook_secret):
        raise HTTPException(status_code=401, detail="Invalid webhook signature")
    return {"status": "accepted", "event": x_github_event}
