
import asyncio
from google.genai import types
from app.services.gemini import client
from app.core.config import settings


async def main():

    model: str = settings.gemini_model # pyright: ignore[reportAssignmentType]

    print("Testing fallback model:", model)

    response = await client.aio.models.generate_content(
    model=model,
    contents="Explain dark matter in two simple sentences.",
    config=types.GenerateContentConfig(
        thinking_config=types.ThinkingConfig(
            thinking_level="LOW" # type: ignore
        )
    )
)

    print("\nResponse:")
    print(response.text)


if __name__ == "__main__":
    asyncio.run(main())
