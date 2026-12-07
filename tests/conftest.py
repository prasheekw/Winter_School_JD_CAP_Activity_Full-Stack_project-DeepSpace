import pytest_asyncio  # pyright: ignore[reportMissingImports]
from httpx import ASGITransport, AsyncClient
from sqlalchemy.ext.asyncio import create_async_engine, async_sessionmaker

from app.core.config import settings
from app.db.database import Base, get_db
from app.db import models
from app.main import app

@pytest_asyncio.fixture
async def test_engine():
    if not settings.test_database_url:
        raise RuntimeError("TEST_DATABASE_URL is not configured.")

    engine = create_async_engine(
        settings.test_database_url,
        echo=False,
    )

    # Create a clean database schema for this test.
    async with engine.begin() as connection:
        await connection.run_sync(Base.metadata.drop_all)
        await connection.run_sync(Base.metadata.create_all)

    yield engine

    # Clean up after the test.
    async with engine.begin() as connection:
        await connection.run_sync(Base.metadata.drop_all)

    await engine.dispose()

@pytest_asyncio.fixture
async def db_session(test_engine):
    TestSessionLocal = async_sessionmaker(
        bind=test_engine,
        expire_on_commit=False,
    )

    async with TestSessionLocal() as session:
        yield session

@pytest_asyncio.fixture
async def client(test_engine):
    TestSessionLocal = async_sessionmaker(
        bind=test_engine,
        expire_on_commit=False,
    )

    async def override_get_db():
        async with TestSessionLocal() as session:
            yield session

    app.dependency_overrides[get_db] = override_get_db

    async with AsyncClient(
        transport=ASGITransport(app=app),
        base_url="http://test",
    ) as test_client:
        yield test_client

    app.dependency_overrides.clear()
