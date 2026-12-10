import pytest
from datetime import datetime, timezone
from sqlalchemy import select
from app.core.security import create_access_token
from app.db.models import User, Paper, SavedPaper

MOCK_PAPER_DATA = {
    "canonical_arxiv_id": "2601.12345",
    "versioned_id": "2601.12345v1",
    "version_number": 1,
    "title": "Testing the Universe",
    "abstract": "A sample abstract for testing.",
    "authors": ["Alice Smith", "Bob Jones"],
    "published": "2026-01-10T10:00:00Z",
    "updated": "2026-01-12T10:00:00Z",
    "categories": ["astro-ph.CO"],
    "primary_category": "astro-ph.CO",
    "abstract_url": "https://arxiv.org/abs/2601.12345",
    "pdf_url": "https://arxiv.org/pdf/2601.12345",
}

async def create_user(db_session, email="test@example.com"):
    user = User(
        google_sub=f"google-{email}",
        email=email,
        name="Test User",
        email_verified=True,
    )
    db_session.add(user)
    await db_session.commit()
    await db_session.refresh(user)
    return user


def authenticate(client, user):
    token = create_access_token(user.id)
    client.cookies.set("access_token", token)

async def create_paper(db_session):
    paper = Paper(
        arxiv_id="2601.12345",
        versioned_id="2601.12345v1",
        version_number=1,
        title="Testing the Universe",
        abstract="A sample abstract for testing.",
        authors=["Alice Smith", "Bob Jones"],
        published=datetime(2026, 1, 10, tzinfo=timezone.utc),
        updated=datetime(2026, 1, 12, tzinfo=timezone.utc),
        categories=["astro-ph.CO"],
        primary_category="astro-ph.CO",
        abstract_url="https://arxiv.org/abs/2601.12345",
        pdf_url="https://arxiv.org/pdf/2601.12345",
    )
    db_session.add(paper)
    await db_session.commit()
    await db_session.refresh(paper)
    return paper

@pytest.mark.asyncio
async def test_save_new_paper(client, db_session, monkeypatch):
    user = await create_user(db_session)
    authenticate(client, user)

    async def mock_fetch_paper(canonical_arxiv_id):
        assert canonical_arxiv_id == "2601.12345"
        return MOCK_PAPER_DATA

    monkeypatch.setattr(
        "app.routers.saved_papers.fetch_paper_by_id",
        mock_fetch_paper,
    )

    response = await client.post(
        "/saved-papers/",
        json={"canonical_arxiv_id": "2601.12345"},
    )

    assert response.status_code == 200
    data = response.json()

    assert data["message"] == "Paper saved successfully."
    assert data["arxiv_id"] == "2601.12345"
    assert data["canonical_arxiv_id"] == "2601.12345"

    paper_result = await db_session.execute(select(Paper))
    papers = paper_result.scalars().all()

    saved_result = await db_session.execute(select(SavedPaper))
    saved_papers = saved_result.scalars().all()

    assert len(papers) == 1
    assert len(saved_papers) == 1
    assert saved_papers[0].user_id == user.id
    assert saved_papers[0].paper_id == papers[0].id

@pytest.mark.asyncio
async def test_save_duplicate_paper_returns_409(
    client, db_session, monkeypatch
):
    user = await create_user(db_session)
    authenticate(client, user)

    async def mock_fetch_paper(canonical_arxiv_id):
        return MOCK_PAPER_DATA

    monkeypatch.setattr(
        "app.routers.saved_papers.fetch_paper_by_id",
        mock_fetch_paper,
    )

    first_response = await client.post(
        "/saved-papers/",
        json={"canonical_arxiv_id": "2601.12345"},
    )
    assert first_response.status_code == 200

    second_response = await client.post(
        "/saved-papers/",
        json={"canonical_arxiv_id": "2601.12345"},
    )

    assert second_response.status_code == 409
    assert second_response.json()["detail"] == "Paper already saved."

    saved_result = await db_session.execute(select(SavedPaper))
    assert len(saved_result.scalars().all()) == 1

@pytest.mark.asyncio
async def test_list_saved_papers_only_returns_current_users_papers(
    client, db_session
):
    user1 = await create_user(db_session, "user1@example.com")
    user2 = await create_user(db_session, "user2@example.com")

    paper = await create_paper(db_session)

    saved1 = SavedPaper(user_id=user1.id, paper_id=paper.id)
    saved2 = SavedPaper(user_id=user2.id, paper_id=paper.id)

    db_session.add_all([saved1, saved2])
    await db_session.commit()

    authenticate(client, user1)

    response = await client.get("/saved-papers/list_saved_papers")

    assert response.status_code == 200
    data = response.json()

    assert data["count"] == 1
    assert len(data["saved_papers"]) == 1
    assert data["saved_papers"][0]["paper"]["title"] == "Testing the Universe"

    # Switch to the second user and verify their library too.
    authenticate(client, user2)

    second_response = await client.get(
        "/saved-papers/list_saved_papers"
    )

    assert second_response.status_code == 200
    assert second_response.json()["count"] == 1

@pytest.mark.asyncio
async def test_unsave_does_not_delete_paper_saved_by_another_user(
    client, db_session
):
    user1 = await create_user(db_session, "user1@example.com")
    user2 = await create_user(db_session, "user2@example.com")

    paper = await create_paper(db_session)

    saved1 = SavedPaper(user_id=user1.id, paper_id=paper.id)
    saved2 = SavedPaper(user_id=user2.id, paper_id=paper.id)

    db_session.add_all([saved1, saved2])
    await db_session.commit()
    await db_session.refresh(saved2)

    authenticate(client, user2)

    response = await client.delete(
        f"/saved-papers/{saved2.id}"
    )

    assert response.status_code == 200
    assert response.json()["metadata_deleted"] is False

    # The canonical paper must still exist.
    existing_paper = await db_session.get(Paper, paper.id)
    assert existing_paper is not None

    # User 1's saved relationship must remain.
    remaining_result = await db_session.execute(
        select(SavedPaper).where(SavedPaper.user_id == user1.id)
    )
    remaining_saved = remaining_result.scalars().all()

    assert len(remaining_saved) == 1
    assert remaining_saved[0].paper_id == paper.id

@pytest.mark.asyncio
async def test_unsave_deletes_orphaned_paper_metadata(
    client, db_session
):
    user = await create_user(db_session)
    paper = await create_paper(db_session)

    saved_paper = SavedPaper(
        user_id=user.id,
        paper_id=paper.id,
    )
    db_session.add(saved_paper)
    await db_session.commit()
    await db_session.refresh(saved_paper)

    authenticate(client, user)

    response = await client.delete(
        f"/saved-papers/{saved_paper.id}"
    )

    assert response.status_code == 200
    assert response.json()["metadata_deleted"] is True

    # Query the database again to verify both records were deleted.
    saved_result = await db_session.execute(
        select(SavedPaper).where(SavedPaper.id == saved_paper.id)
    )
    assert saved_result.scalar_one_or_none() is None

    paper_result = await db_session.execute(
        select(Paper).where(Paper.id == paper.id)
    )
    assert paper_result.scalar_one_or_none() is None

@pytest.mark.asyncio
async def test_saved_papers_requires_authentication(client):
    response = await client.get("/saved-papers/list_saved_papers")

    assert response.status_code == 401