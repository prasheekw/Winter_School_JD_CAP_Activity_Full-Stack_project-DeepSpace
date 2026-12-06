from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import desc, select, func, or_
from sqlalchemy.ext.asyncio import AsyncSession
from math import ceil
from app.db.database import get_db
from app.db.models import Paper
from app.schemas.paper import PaperRead, PaperSearchResponse
from app.services.arxiv import ArxivServiceError
from app.services.paper_discovery import discover_papers

router = APIRouter(prefix="/papers", tags=["papers"])

@router.get("", response_model=PaperSearchResponse)
async def list_papers( page: int = Query(default=1, ge=1), page_size: int = Query(default=10, ge=1, le=100), db: AsyncSession = Depends(get_db),):
    count_statement = select(func.count()).select_from(Paper)
    total_results = await db.scalar(count_statement)

    statement = (
        select(Paper)
        .order_by(desc(Paper.published))
        .offset((page - 1) * page_size)
        .limit(page_size)
    )

    result = await db.execute(statement)
    papers = result.scalars().all()

    return PaperSearchResponse(
        total_results=total_results or 0,
        page=page,
        page_size=page_size,
        total_pages=ceil((total_results or 0) / page_size),
        papers=[PaperRead.model_validate(paper)
                for paper in papers
            ],
    )


@router.get("/discover")
async def discover_papers_endpoint(
    q: str = Query(min_length=1, max_length=300),
    page_size: int = Query(default=10, ge=1, le=100),
    max_results: int = Query(default=100, ge=1, le=500),
):
    if not q.strip():
        raise HTTPException(
            status_code=422,
            detail="Search query cannot be blank.",
        )

    try:
        discovery_result = await discover_papers(
            query=q.strip(),
            page_size=page_size,
            max_results=max_results,
        )
    except ArxivServiceError as exc:
        raise HTTPException(
            status_code=exc.status_code,
            detail=str(exc),
        ) from exc

    return discovery_result


@router.get("/{arxiv_id}", response_model=PaperRead)
async def get_paper(
    arxiv_id: str,
    db: AsyncSession = Depends(get_db),
):
    statement = select(Paper).where(Paper.arxiv_id == arxiv_id)

    result = await db.execute(statement)
    paper = result.scalar_one_or_none()

    if paper is None:
        raise HTTPException(
            status_code=404,
            detail="Paper not found.",
        )

    return paper