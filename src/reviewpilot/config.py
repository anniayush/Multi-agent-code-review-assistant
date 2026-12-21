"""Application configuration loaded from environment variables."""

from functools import lru_cache
from typing import Literal

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    app_env: str = "development"
    database_url: str = "sqlite:///./reviewpilot.db"
    github_token: str = ""
    github_webhook_secret: str = ""
    llm_provider: str = "mock"
    llm_api_key: str = ""
    llm_model: str = ""
    min_severity: Literal["low", "medium", "high", "critical"] = "low"
    auto_publish: bool = False


@lru_cache
def get_settings() -> Settings:
    return Settings()
