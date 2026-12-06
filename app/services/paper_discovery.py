from app.services.arxiv import search_papers

async def discover_papers(query: str, page_size: int = 10, max_results: int = 100,) -> dict[str, object]:

    result = await search_papers(
        query,
        page_size=page_size,
        max_results=max_results,
    )

    return {
        "total_results": result.total_results,
        "papers": result.papers,
    }