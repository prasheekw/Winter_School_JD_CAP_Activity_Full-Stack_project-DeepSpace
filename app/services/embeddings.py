from typing import Literal
from google import genai
from google.genai import types
from app.core.config import settings

EMBEDDING_MODEL = "gemini-embedding-001"
EMBEDDING_DIMENSIONS = 768

client = genai.Client(
    api_key=settings.gemini_api_key.get_secret_value(),
    http_options=types.HttpOptions(
        timeout=60_000,
        retry_options=types.HttpRetryOptions(attempts=1),
    ),
)


async def generate_embeddings(texts: list[str],task_type: Literal["RETRIEVAL_DOCUMENT", "RETRIEVAL_QUERY"],) -> list[list[float]]:
    """Generate embeddings for a batch of text inputs."""

    if not texts:
        raise ValueError("At least one text is required.")

    if any(not text.strip() for text in texts):
        raise ValueError("Text inputs cannot be empty.")

    response = await client.aio.models.embed_content(
        model=EMBEDDING_MODEL,
        contents=texts,
        config=types.EmbedContentConfig(
            task_type=task_type,
            output_dimensionality=EMBEDDING_DIMENSIONS,
        ),
    )

    if not response.embeddings:
        raise RuntimeError("Gemini returned no embeddings.")

    if len(response.embeddings) != len(texts):
        raise RuntimeError("Gemini returned an unexpected number of embeddings.")

    embeddings: list[list[float]] = []

    for item in response.embeddings:
        if item.values is None:
            raise RuntimeError("Gemini returned an empty embedding.")

        if len(item.values) != EMBEDDING_DIMENSIONS:
            raise RuntimeError(
                f"Expected {EMBEDDING_DIMENSIONS} dimensions, "
                f"received {len(item.values)}."
            )

        embeddings.append(item.values)

    return embeddings