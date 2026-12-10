
from collections.abc import Sequence

from groq import APIConnectionError, APITimeoutError, APIStatusError

from app.services.arxiv import ArxivPaper
from app.services.groq import generate_research_report as generate_groq_report
from app.services.gemini import generate_research_report as generate_gemini_report


async def generate_report(
    query: str,
    papers: Sequence[ArxivPaper],
) -> str:
    try:
        print("Generating report using Groq...")

        return await generate_groq_report(
            query=query,
            papers=papers,
        )

    except (APIConnectionError, APITimeoutError) as exc:
        print(f"Groq connection/timeout error: {exc}")

    except APIStatusError as exc:
        if exc.status_code not in (408, 409, 429) and exc.status_code < 500:
            raise

        print(f"Groq API error ({exc.status_code}): {exc}")

    print("Groq unavailable. Switching to Gemini...")

    return await generate_gemini_report(
        query=query,
        papers=papers,
    )
