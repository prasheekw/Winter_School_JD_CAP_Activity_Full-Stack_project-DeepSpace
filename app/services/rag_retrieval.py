from typing import TypedDict
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from app.db.models import Paper, PaperChunk, SavedPaper
from app.services.embeddings import generate_embeddings

class RetrievedChunk(TypedDict):
    content: str
    title: str
    arxiv_id: str
    page_number: int | None
    chunk_index: int
    distance: float

async def retrieve_relevant_chunks(query: str,user_id: int,db: AsyncSession,top_k: int = 5,) -> list[RetrievedChunk]:
    """Retrieve relevant chunks from the user's saved papers."""

    if not query.strip():
        raise ValueError("Search query cannot be empty.")

    if top_k <= 0:
        raise ValueError("top_k must be positive.")

    query_embeddings = await generate_embeddings(texts=[query],task_type="RETRIEVAL_QUERY",)

    query_embedding = query_embeddings[0]

    distance = PaperChunk.embedding.cosine_distance(query_embedding)

    statement = (
        select(
            PaperChunk.content,
            PaperChunk.page_number,
            PaperChunk.chunk_index,
            Paper.title,
            Paper.arxiv_id,
            distance.label("distance"),
        )
        .join(Paper, PaperChunk.paper_id == Paper.id)
        .join(SavedPaper, SavedPaper.paper_id == Paper.id)
        .where(SavedPaper.user_id == user_id)
        .order_by(distance)
        .limit(top_k)
    )

    result = await db.execute(statement)

    retrieved_chunks: list[RetrievedChunk] = []

    for row in result:
        retrieved_chunks.append(
            {
                "content": row.content,
                "title": row.title,
                "arxiv_id": row.arxiv_id,
                "page_number": row.page_number,
                "chunk_index": row.chunk_index,
                "distance": float(row.distance),
            }
        )

    return retrieved_chunks