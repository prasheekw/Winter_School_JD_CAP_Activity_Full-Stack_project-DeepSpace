from groq import AsyncGroq
from app.core.config import settings
import json
from collections.abc import Sequence
from app.services.arxiv import ArxivPaper

client = AsyncGroq(api_key=settings.groq_api_key.get_secret_value(), timeout=60.0, max_retries=0)

async def generate_research_report(query: str, papers:  Sequence[ArxivPaper]) -> str:

    prompt = f"""
    You are DeepSpace, an astronomical research assistant.

    The user searched for: {query}

    Below are research papers retrieved from arXiv:
    {papers}

    Your tasks:

    1. Explain each research paper in simple, understandable language.
    2. Explain why the research is scientifically interesting.
    3. Provide an overall summary of the retrieved papers.
    4. Do not invent facts or findings that are not supported
    by the supplied data.
    5. Do not invent source links.
    6. If information is insufficient, explicitly mention it.
    7. Never present general scientific knowledge as a finding
    from the supplied research papers.
    8. You may provide general scientific background, but clearly
    label it as background information.

    Use clear headings and avoid unnecessarily technical language.
    """

    response = await client.chat.completions.create(
        model=settings.groq_model,
        messages=[
            {
                "role": "system",
                "content": "You are a careful scientific research assistant.",
            },
            {
                "role": "user",
                "content": prompt,
            },
        ],
        temperature=0.3,
    )

    report = response.choices[0].message.content

    if not report or not report.strip():
        raise RuntimeError("Groq returned an empty response.")

    return report.strip()

async def query_understanding_groq(query: str) -> dict:
    prompt = f"""
    You are the query understanding component of DeepSpace,
    an astronomical research assistant.

    Understand the user's request and convert it into concise,
    relevant scientific search keywords suitable for arXiv.

    User request: {query}

    Rules:
    - Remove conversational phrases such as "tell me about".
    - Preserve the main scientific topic or celestial object.
    - Add relevant scientific keywords where appropriate.
    - Do not invent a different topic.
    - Return ONLY valid JSON in this exact format:
    {{"search_query": "concise scientific search keywords"}}
    """

    response = await client.chat.completions.create(
        model=settings.groq_model,
        messages=[
            {
                "role": "system",
                "content": "You are a precise scientific query-understanding assistant."
            },
            {"role": "user", "content": prompt},
        ],
        temperature=0.1,
        response_format={"type": "json_object"},
    )

    content = response.choices[0].message.content

    if not content:
        raise RuntimeError("Groq returned an empty response.")

    try:
        result = json.loads(content)
    except json.JSONDecodeError as exc:
        raise RuntimeError("Groq returned invalid JSON.") from exc

    search_query = result.get("search_query")

    if not isinstance(search_query, str) or not search_query.strip():
        raise RuntimeError("Groq returned an invalid search_query.")

    return {"search_query": search_query.strip()}
