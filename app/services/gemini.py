from google import genai
from google.genai import types, errors
from app.core.config import settings
import json
from collections.abc import Sequence
from app.services.arxiv import ArxivPaper

client = genai.Client(api_key=settings.gemini_api_key.get_secret_value(), 
                    http_options=types.HttpOptions(
                    timeout=120_000,
                    retry_options=types.HttpRetryOptions(
                        attempts=1,
                    ),
                ),
            )

async def generate_with_fallback(prompt: str, config: types.GenerateContentConfig,):
    primary_model = settings.gemini_model
    fallback_model = settings.gemini_fallback_model

    try:
        response = await client.aio.models.generate_content(
            model=primary_model,
            contents=prompt,
            config=config,
        )

        return response

    except errors.APIError as exc:

        # Only switch models when the primary model
        # is temporarily unavailable.
        if exc.code != 503:
            raise

        # No fallback configured, or same model.
        if not fallback_model or fallback_model == primary_model:
            raise

        print(
            f"{primary_model} unavailable. "
            f"Trying {fallback_model}..."
        )

        try:
            response = await client.aio.models.generate_content(
                model=fallback_model,
                contents=prompt,
                config=config,
            )

            return response

        except Exception as fallback_exc:
            raise RuntimeError(
                "Both primary and fallback Gemini models failed."
            ) from fallback_exc


async def generate_research_report(query:str, papers: Sequence[ArxivPaper]) -> str:

    prompt = f"""
    
        You are DeepSpace, an astronomical research assistant.

        The user searched for: {query}

        Below are research papers retrieved from arXiv:
        {papers}

        Your task:

        1. Explain each research paper in simple, understandable language.
        2. Explain each astronomical observation using its available metadata.
        3. Explain why the information is scientifically interesting.
        4. Provide an overall summary of the retrieved information.
        5. Do not invent facts or findings that are not supported
        by the supplied data.
        6. Do not invent source links.
        7. Clearly distinguish research findings from observation metadata.
        8. If information is insufficient, explicitly mention it.
        9. Never present general scientific knowledge as a finding
           from the supplied research papers or observations.
        10. You may provide general scientific background, but clearly
            label it as background information.

        Use clear headings and avoid unnecessarily technical language."""

    response = await generate_with_fallback(
        prompt=prompt,
        config=types.GenerateContentConfig(
            temperature=0.3,
        ),
    )

    if not response.text:
        raise RuntimeError("Gemini returned an empty response.")

    return response.text

async def query_understanding(query:str) -> dict:

    prompt = f"""
    You are the query understanding component of DeepSpace,
    an astronomical research assistant.

    Understand the user's request and return a JSON object.

    User request:
    {query}

    Your tasks:

    1. Convert the user's request into concise, relevant
       scientific search keywords for arXiv.

    2. Identify whether the user explicitly asks about
       a specific celestial object.

    3. If a specific celestial object is explicitly mentioned,
       return its name in mast_object.

    4. If the request is about a general scientific topic,
       return null for mast_object.

    Important rules:

    - Do not classify general topics such as dark matter,
      black holes, galaxies, or cosmic expansion as specific
      MAST objects.
    - Examples of specific objects include Saturn, M31,
      Andromeda Galaxy, and Crab Nebula.
    - Do not invent a celestial object that the user
      did not mention.
    - Keep search_query concise and suitable for arXiv.

    Return ONLY valid JSON in this exact format:

    {{
        "search_query": "concise scientific search keywords"
    }}
    
    """

    response = await generate_with_fallback(
        prompt=prompt,
        config=types.GenerateContentConfig(
            temperature=0.1,
            response_mime_type="application/json",
        ),
    )

    if not response.text:
        raise RuntimeError("Gemini could not understand the query.")

    try:
        result = json.loads(response.text)

    except json.JSONDecodeError as exe:
        raise RuntimeError("Gemini returned invalid JSON.") from exe

    search_query = result.get("search_query")

    if not isinstance(search_query, str) or not search_query.strip():
        raise RuntimeError("Gemini returned an invalid search_query.")

    return {
        "search_query": search_query.strip()
    }