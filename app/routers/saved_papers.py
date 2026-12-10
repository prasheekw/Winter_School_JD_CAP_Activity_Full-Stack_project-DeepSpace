from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from app.core.dependencies import get_current_user
from app.db.database import get_db
from app.db.models import User, Paper, SavedPaper
from datetime import datetime
from sqlalchemy.exc import IntegrityError
from app.services.arxiv import fetch_paper_by_id, ArxivServiceError
from app.schemas.saved_paper import SavePaperRequest

router = APIRouter(prefix="/saved-papers", tags=["Saved Papers"], dependencies=[Depends(get_current_user)])

@router.post("/{arxiv_id}")
async def save_paper(
    request: SavePaperRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    canonical_arxiv_id = request.canonical_arxiv_id.strip()

    # 1. Check whether the paper already exists.
    result = await db.execute(
        select(Paper).where(Paper.arxiv_id == canonical_arxiv_id)
    )
    paper = result.scalar_one_or_none()

    # 2. Fetch and store metadata only if it doesn't exist.
    if paper is None:
        try:
            paper_data = await fetch_paper_by_id(canonical_arxiv_id)

        except ArxivServiceError as exc:
            raise HTTPException(
                status_code=exc.status_code,
                detail=str(exc),
            ) from exc

        # Verify that arXiv returned the paper we requested.
        if paper_data["canonical_arxiv_id"] != canonical_arxiv_id:
            raise HTTPException(
                status_code=400,
                detail="The returned paper identifier does not match.",
            )

        published = datetime.fromisoformat(
            paper_data["published"].replace("Z", "+00:00")
        )
        updated = datetime.fromisoformat(
            paper_data["updated"].replace("Z", "+00:00")
        )

        paper = Paper(
            arxiv_id=paper_data["canonical_arxiv_id"],
            versioned_id=paper_data["versioned_id"],
            version_number=paper_data["version_number"] or 1,
            title=paper_data["title"],
            abstract=paper_data["abstract"],
            authors=paper_data["authors"],
            published=published,
            updated=updated,
            categories=paper_data["categories"],
            primary_category=paper_data["primary_category"],
            abstract_url=paper_data["abstract_url"],
            pdf_url=paper_data["pdf_url"],
        )

        db.add(paper)

        try:
            await db.flush()

        except IntegrityError:
            # Another user may have inserted this paper simultaneously.
            await db.rollback()

            result = await db.execute(
                select(Paper).where(
                    Paper.arxiv_id == canonical_arxiv_id
                )
            )
            paper = result.scalar_one_or_none()

            if paper is None:
                raise HTTPException(
                    status_code=500,
                    detail="Could not save paper metadata.",
                )

    # 3. Check whether this user already saved the paper.
    result = await db.execute(
        select(SavedPaper).where(
            SavedPaper.user_id == current_user.id,
            SavedPaper.paper_id == paper.id,
        )
    )

    if result.scalar_one_or_none():
        raise HTTPException(
            status_code=409,
            detail="Paper already saved.",
        )

    # 4. Create the user's personal library relationship.
    saved_paper = SavedPaper(
        user_id=current_user.id,
        paper_id=paper.id,
    )

    db.add(saved_paper)

    try:
        await db.commit()
        await db.refresh(saved_paper)

    except IntegrityError:
        await db.rollback()
        raise HTTPException(
            status_code=409,
            detail="Paper already saved.",
        )

    return {
        "message": "Paper saved successfully.",
        "saved_paper_id": saved_paper.id,
        "paper_id": paper.id,
        "arxiv_id": paper.arxiv_id.split("/")[-1],
        "canonical_arxiv_id": paper.arxiv_id,
        "saved_at": saved_paper.saved_at,
    }

@router.get("/list_saved_papers")
async def get_saved_papers(current_user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(SavedPaper, Paper)
        .join(Paper, SavedPaper.paper_id == Paper.id)
        .where(SavedPaper.user_id == current_user.id)
        .order_by(SavedPaper.saved_at.desc())
    )

    rows = result.all()

    return {
        "count": len(rows),
        "saved_papers": [
            {
                "saved_paper_id": saved_paper.id,
                "saved_at": saved_paper.saved_at,
                "paper": {
                    "paper_id": paper.id,
                    "arxiv_id": paper.arxiv_id.rsplit("/", 1)[-1],
                    "canonical_arxiv_id": paper.arxiv_id,
                    "versioned_id": paper.versioned_id,
                    "version_number": paper.version_number,
                    "title": paper.title,
                    "abstract": paper.abstract,
                    "authors": paper.authors,
                    "published": paper.published,
                    "updated": paper.updated,
                    "categories": paper.categories,
                    "primary_category": paper.primary_category,
                    "abstract_url": paper.abstract_url,
                    "pdf_url": paper.pdf_url,
                },
            }
            for saved_paper, paper in rows
        ],
    }

@router.delete("/{saved_paper_id}")
async def unsave_paper(saved_paper_id: int, current_user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    # Find this saved-paper relationship belonging to the current user.
    result = await db.execute(
        select(SavedPaper).where(
            SavedPaper.id == saved_paper_id,
            SavedPaper.user_id == current_user.id,
        )
    )
    saved_paper = result.scalar_one_or_none()

    if saved_paper is None:
        raise HTTPException(status_code=404, detail="Saved paper not found in your library.")

    # Remember the paper ID before deleting the relationship.
    paper_id = saved_paper.paper_id

    # Remove only this user's saved-paper relationship.
    await db.delete(saved_paper)
    await db.flush()

    # Check whether any other user has saved this paper.
    result = await db.execute(
        select(SavedPaper.id)
        .where(SavedPaper.paper_id == paper_id)
        .limit(1)
    )
    another_saved_reference = result.scalar_one_or_none()

    metadata_deleted = False

    # If nobody else has saved it, remove the orphaned paper metadata.
    if another_saved_reference is None:
        paper = await db.get(Paper, paper_id)

        if paper is not None:
            await db.delete(paper)
            metadata_deleted = True

    # Commit both operations together.
    await db.commit()

    return {
        "message": "Paper removed from your library.",
        "saved_paper_id": saved_paper_id,
        "paper_id": paper_id,
        "metadata_deleted": metadata_deleted,
    }
