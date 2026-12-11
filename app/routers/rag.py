from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from app.core.dependencies import get_current_user
from app.db.database import get_db
from app.db.models import User, Paper, SavedPaper
from app.schemas.rag import RAGAskRequest,RAGAskResponse,RAGSource,RAGIngestResponse
from app.services.rag_ingestion import ingest_paper
from app.services.rag_retrieval import retrieve_relevant_chunks
from app.services.groq import generate_rag_answer

router = APIRouter(prefix="/rag",tags=["RAG"],dependencies=[Depends(get_current_user)],)

@router.post("/ingest/{saved_paper_id}", response_model=RAGIngestResponse)
async def ingest_saved_paper(saved_paper_id: int,current_user: User = Depends(get_current_user),db: AsyncSession = Depends(get_db),):
    result = await db.execute(
        select(SavedPaper, Paper)
        .join(Paper, SavedPaper.paper_id == Paper.id)
        .where(
            SavedPaper.id == saved_paper_id,
            SavedPaper.user_id == current_user.id,
        )
    )

    row = result.one_or_none()

    if row is None:
        raise HTTPException(status_code=404,detail="Saved paper not found in your library.",)

    saved_paper, paper = row

    try:
        chunks_processed = await ingest_paper(paper=paper, db=db)
        await db.commit()

    except ValueError as exc:
        await db.rollback()
        raise HTTPException(status_code=400, detail=str(exc)) from exc

    except Exception as exc:
        await db.rollback()
        print(f"Paper ingestion failed: {exc}")
        raise HTTPException(status_code=500,detail="Could not process this research paper.",) from exc

    return RAGIngestResponse(
        message=(
            "Paper processed successfully."
            if chunks_processed > 0
            else "Paper is already processed."
        ),
        saved_paper_id=saved_paper.id,
        arxiv_id=paper.arxiv_id,
        chunks_processed=chunks_processed,
    )

@router.post("/ask", response_model=RAGAskResponse)
async def ask_rag(request: RAGAskRequest,current_user: User = Depends(get_current_user),db: AsyncSession = Depends(get_db),):
    query = request.query.strip()

    if not query:
        raise HTTPException(status_code=400,detail="Question cannot be empty.",)

    # Check whether the user has any saved papers.
    saved_paper_exists = await db.scalar(
        select(SavedPaper.id)
        .where(SavedPaper.user_id == current_user.id)
        .limit(1)
    )

    if saved_paper_exists is None:
        raise HTTPException(status_code=400,detail="Save research papers to your library before using Talk to Papers.",)

    try:
        chunks = await retrieve_relevant_chunks(
            query=query,
            user_id=current_user.id,
            db=db,
            top_k=5,
        )

        if not chunks:
            return RAGAskResponse(
                query=query,
                answer=(
                    "I couldn't find relevant information in your processed "
                    "saved papers. Make sure you have processed your papers "
                    "using the ingestion endpoint."
                ),
                sources=[],
            )

        answer = await generate_rag_answer(query=query,chunks=chunks,)

        # Build unique source references from retrieved passages.
        unique_sources = {(chunk["title"], chunk["arxiv_id"], chunk["page_number"])for chunk in chunks}

        sources = [
            RAGSource(
                title=title,
                arxiv_id=arxiv_id,
                page_number=page_number,
            )
            for title, arxiv_id, page_number in unique_sources
        ]

        return RAGAskResponse(query=query,answer=answer,sources=sources,)

    except Exception as exc:
        print(f"RAG question failed: {exc}")
        raise HTTPException(status_code=500,detail="Could not generate an answer from your saved papers.",) from exc