from functools import lru_cache
from typing import Literal

from pydantic_settings import BaseSettings, SettingsConfigDict

AppEnv = Literal["local", "staging", "production"]
LogLevel = Literal[
    "trace",
    "debug",
    "info",
    "warn",
    "warning",
    "error",
    "fatal",
    "critical",
    "silent",
]


class Settings(BaseSettings):
    """Validates the env contract variables this service needs.

    Missing or malformed values fail fast at startup with a clear
    pydantic-settings validation error.
    """

    model_config = SettingsConfigDict(
        env_file=(".env", "../../.env"),
        env_file_encoding="utf-8",
        extra="ignore",
        case_sensitive=False,
    )

    app_env: AppEnv = "local"
    log_level: LogLevel = "info"
    git_sha: str = "local"

    internal_ai_token: str

    sentry_dsn_ai: str = ""


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    return Settings()
