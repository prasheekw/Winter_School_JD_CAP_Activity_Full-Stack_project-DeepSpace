import pytest
from datetime import datetime, timezone

from app.core.security import create_access_token
from app.db.models import User, Paper, SavedPaper
from app.routers import rag


async def create_test_user(db_session, email: str):
    user = User(
        google_sub=f"google-{email}",
        email=email,
        name="Test User",
        email_verified=True,
    )
    db_session.add(user)
    await db_session.flush()
    return user


async def create_test_paper(db_session):
    now = datetime.now(timezone.utc)

    paper = Paper(
        arxiv_id="2611.14472",
        versioned_id="2611.14472v1",
        version_number=1,
        title="Test Research Paper",
        abstract="A test research paper.",
        authors=["Test Author"],
        published=now,
        updated=now,
        categories=["astro-ph"],
        primary_category="astro-ph",
        abstract_url="https://arxiv.org/abs/2611.14472",
        pdf_url="https://arxiv.org/pdf/2611.14472",
    )
    db_session.add(paper)
    await db_session.flush()
    return paper


@pytest.mark.asyncio
async def test_user_cannot_ingest_another_users_paper(client, db_session):
    owner = await create_test_user(db_session, "owner@example.com")
    other_user = await create_test_user(db_session, "other@example.com")
    paper = await create_test_paper(db_session)

    saved_paper = SavedPaper(user_id=owner.id,paper_id=paper.id,)
    db_session.add(saved_paper)
    await db_session.commit()
    await db_session.refresh(saved_paper)

    # Authenticate as the other user.
    client.cookies.set("access_token",create_access_token(other_user.id),)

    response = await client.post(f"/rag/ingest/{saved_paper.id}")

    assert response.status_code == 404
    assert response.json()["detail"] == ("Saved paper not found in your library.")


@pytest.mark.asyncio
async def test_rag_ask_uses_authenticated_user(client, db_session, monkeypatch):
    user = await create_test_user(db_session, "rag@example.com")
    paper = await create_test_paper(db_session)

    saved_paper = SavedPaper(user_id=user.id,paper_id=paper.id,)
    db_session.add(saved_paper)
    await db_session.commit()

    client.cookies.set("access_token",create_access_token(user.id),)

    # Mock retrieval to avoid database vector operations.
    async def mock_retrieve(query, user_id, db, top_k):
        assert user_id == user.id
        assert top_k == 5

        return [
            {
                "content": "The paper investigates r-process abundance variations.",
                "title": "Test Research Paper",
                "arxiv_id": "2611.14472",
                "page_number": 1,
                "chunk_index": 0,
                "distance": 0.15,
            }
        ]

    # Mock Groq answer generation.
    async def mock_generate_answer(query, chunks):
        assert query == "What is the paper about?"
        assert len(chunks) == 1
        return "The paper investigates r-process abundance variations."

    monkeypatch.setattr(rag,"retrieve_relevant_chunks",mock_retrieve,)
    monkeypatch.setattr(rag,"generate_rag_answer",mock_generate_answer,)

    response = await client.post("/rag/ask",json={"query": "What is the paper about?"},)

    assert response.status_code == 200

    data = response.json()

    assert data["query"] == "What is the paper about?"
    assert "r-process abundance variations" in data["answer"]
    assert len(data["sources"]) == 1
    assert data["sources"][0]["arxiv_id"] == "2611.14472"
    assert data["sources"][0]["page_number"] == 1