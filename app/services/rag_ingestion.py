from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from app.db.models import Paper, PaperChunk
from app.services.pdf_processor import process_pdf
from app.services.chunker import create_chunks
from app.services.embeddings import generate_embeddings

EMBEDDING_BATCH_SIZE = 16

async def ingest_paper(paper: Paper,db: AsyncSession,) -> int:
    """Extract, chunk, embed, and store a paper's content.

    Returns the number of chunks stored.
    """

    existing_chunk = await db.scalar(
        select(PaperChunk.id)
        .where(PaperChunk.paper_id == paper.id)
        .limit(1)
    )

    if existing_chunk is not None:
        return 0

    if not paper.pdf_url:
        raise ValueError("This paper does not have a PDF URL.")

    pages = await process_pdf(paper.pdf_url)
    chunks = create_chunks(pages)

    if not chunks:
        raise ValueError("No text chunks were generated from this paper.")

    embeddings: list[list[float]] = []

    for start in range(0, len(chunks), EMBEDDING_BATCH_SIZE):
        batch = chunks[start:start + EMBEDDING_BATCH_SIZE]

        batch_embeddings = await generate_embeddings(
            texts=[chunk["content"] for chunk in batch],
            task_type="RETRIEVAL_DOCUMENT",
        )

        embeddings.extend(batch_embeddings)

    if len(embeddings) != len(chunks):
        raise RuntimeError("Embedding count does not match chunk count.")

    for chunk, embedding in zip(chunks, embeddings):
        db.add(
            PaperChunk(
                paper_id=paper.id,
                chunk_index=chunk["chunk_index"],
                page_number=chunk["page_number"],
                content=chunk["content"],
                embedding=embedding,
            )
        )

    await db.flush()

    return len(chunks)