from app.services.gemini import query_understanding as gemini_query_understanding
from app.services.groq import query_understanding_groq

async def understand_query(query: str) -> dict:
    try:
        print("Understanding query using Gemini...")
        return await gemini_query_understanding(query)

    except Exception as exc:
        print(f"Gemini query understanding failed: {exc}")

    print("Switching to Groq for query understanding...")

    return await query_understanding_groq(query)