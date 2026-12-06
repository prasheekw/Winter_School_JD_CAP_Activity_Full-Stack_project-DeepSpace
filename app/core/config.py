from pydantic import Field, SecretStr
from pydantic_settings import BaseSettings, SettingsConfigDict

class Settings(BaseSettings):
    database_url: str = Field(
        validation_alias="DB_CONNECTION",
    )

    arxiv_base_url: str = "https://export.arxiv.org/api/query"
    arxiv_timeout_seconds: float = 30.0
    app_name: str = "DeepSpace"

    gemini_api_key: SecretStr
    gemini_model: str
    gemini_fallback_model: str | None = None

    groq_api_key: SecretStr
    groq_model: str

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

settings = Settings()