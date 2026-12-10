import pytest
from app.core.security import create_access_token
from app.db.models import User

@pytest.mark.asyncio
async def test_discover_papers_success(client, db_session, monkeypatch):
    user = User(
        google_sub="discovery-test-sub",
        email="discovery@example.com",
        name="Discovery Test",
        email_verified=True,
    )
    db_session.add(user)
    await db_session.commit()
    await db_session.refresh(user)

    client.cookies.set("access_token", create_access_token(user.id))

    mock_result = {
        "total_results": 1,
        "papers": [
            {
                "arxiv_id": "2601.12345",
                "title": "Exploring Dark Matter",
                "abstract": "A sample research abstract.",
            }
        ],
    }

    async def mock_discover_papers(query, page_size, max_results):
        assert query == "dark matter"
        assert page_size == 10
        assert max_results == 100
        return mock_result

    monkeypatch.setattr(
        "app.routers.papers.discover_papers",
        mock_discover_papers,
    )

    response = await client.get(
        "/papers/discover",
        params={"q": "  dark matter  "},
    )

    assert response.status_code == 200
    assert response.json() == mock_result


@pytest.mark.asyncio
async def test_discover_requires_authentication(client):
    response = await client.get(
        "/papers/discover",
        params={"q": "dark matter"},
    )

    assert response.status_code == 401
