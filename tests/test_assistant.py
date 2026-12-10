from types import SimpleNamespace
from unittest.mock import AsyncMock
import pytest
from app.core.security import create_access_token
from app.db.models import User

@pytest.mark.asyncio
async def test_assistant_generates_report_successfully(client, db_session, monkeypatch):
    # Create a test user.
    user = User(
        google_sub="assistant-test-sub",
        email="assistant@example.com",
        name="Assistant Test",
        email_verified=True,
    )
    db_session.add(user)
    await db_session.commit()
    await db_session.refresh(user)

    # Authenticate the test user.
    access_token = create_access_token(user.id)
    client.cookies.set("access_token", access_token)

    # Mock query understanding.
    mock_understand_query = AsyncMock(return_value={"search_query": "all:Saturn"})

    # Mock arXiv search results.
    mock_papers = [
        {
            "title": "The Rings of Saturn",
            "abstract_url": "https://arxiv.org/abs/1234.5678",
            "pdf_url": "https://arxiv.org/pdf/1234.5678",
        }
    ]

    mock_search_papers = AsyncMock(return_value=SimpleNamespace(papers=mock_papers))

    # Mock AI report generation.
    mock_generate_report = AsyncMock(return_value="Saturn has a complex ring system.")

    # Replace the actual service functions with mocks.
    monkeypatch.setattr("app.routers.assistant.understand_query", mock_understand_query)
    monkeypatch.setattr("app.routers.assistant.search_papers", mock_search_papers)
    monkeypatch.setattr("app.routers.assistant.generate_report", mock_generate_report)

    response = await client.post("/assistant/ask", json={"query": "Tell me about Saturn"})

    assert response.status_code == 200

    data = response.json()

    assert data["query"] == "Tell me about Saturn"
    assert data["report"] == "Saturn has a complex ring system."

    assert len(data["papers"]) == 1
    assert data["papers"][0]["title"] == "The Rings of Saturn"
    assert data["papers"][0]["abstract_url"] == ("https://arxiv.org/abs/1234.5678")
    assert data["papers"][0]["pdf_url"] == ("https://arxiv.org/pdf/1234.5678")

    # Verify that all three services were called correctly.
    mock_understand_query.assert_awaited_once_with("Tell me about Saturn")
    mock_search_papers.assert_awaited_once_with(query="all:Saturn", page_size=5, max_results=5)
    mock_generate_report.assert_awaited_once_with(query="Tell me about Saturn", papers=mock_papers)

@pytest.mark.asyncio
async def test_assistant_requires_authentication(client):
    response = await client.post("/assistant/ask", json={"query": "Tell me about Saturn"})

    assert response.status_code == 401
    assert response.json() == {"detail": "Authentication required."}