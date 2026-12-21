from reviewpilot.api.webhooks import verify_signature


def test_signature_verification() -> None:
    import hashlib
    import hmac

    body, secret = b"{}", "secret"
    signature = "sha256=" + hmac.new(secret.encode(), body, hashlib.sha256).hexdigest()
    assert verify_signature(body, signature, secret)
    assert not verify_signature(body, "sha256=bad", secret)
