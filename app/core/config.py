from pydantic import Field, SecretStr
from pydantic_settings import BaseSettings, SettingsConfigDict
from typing import Literal

class Settings(BaseSettings):
    database_url: str = Field(
        validation_alias="DB_CONNECTION",
    )
    test_database_url: str | None = None

    arxiv_base_url: str = "https://export.arxiv.org/api/query"
    arxiv_timeout_seconds: float = 30.0
    app_name: str = "DeepSpace"

    # Gemini API
    gemini_api_key: SecretStr
    gemini_model: str
    gemini_fallback_model: str | None = None

    # Groq API
    groq_api_key: SecretStr
    groq_model: str

    # Google OAuth / OIDC
    google_client_id: str
    google_client_secret: SecretStr
    google_redirect_uri: str

    # Session Security
    session_secret_key: SecretStr

    cookie_secure: bool = False
    cookie_samesite: Literal["lax", "strict", "none"] = "lax"
    frontend_url: str = "http://localhost:5173"

    # JWT configuration
    jwt_secret_key: SecretStr
    jwt_algorithm: str = "HS256"
    jwt_issuer: str = "deepspace"
    jwt_audience: str = "deepspace-client"

    access_token_expiration_minutes: int = 15
    refresh_token_expire_days: int = 7

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

settings = Settings()