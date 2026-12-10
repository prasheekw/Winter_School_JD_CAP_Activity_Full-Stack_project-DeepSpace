import pytest
import jwt
from app.core.config import settings
from sqlalchemy import select
from datetime import datetime, timedelta, timezone
from uuid import uuid4
from app.core.security import create_access_token, create_refresh_token, hash_refresh_token
from app.db.models import User, RefreshToken

@pytest.mark.asyncio
async def test_me_requires_authentication(client):
    response = await client.get("/auth/me")

    assert response.status_code == 401
    assert response.json() == {
        "detail": "Authentication required."
    }

@pytest.mark.asyncio
async def test_me_returns_authenticated_user(client, db_session):
    # Create a test user
    user = User(
        google_sub="test-google-sub-123",
        email="test@example.com",
        name="Test User",
        email_verified=True,
    )

    db_session.add(user)
    await db_session.commit()
    await db_session.refresh(user)

    # Generate a valid application access token
    access_token = create_access_token(user.id)

    # Send the token through the authentication cookie
    client.cookies.set("access_token", access_token)

    response = await client.get("/auth/me")

    assert response.status_code == 200

    data = response.json()

    assert data["id"] == user.id
    assert data["email"] == "test@example.com"
    assert data["name"] == "Test User"
    assert data["email_verified"] is True


@pytest.mark.asyncio
async def test_refresh_rotates_tokens(client, db_session):
    # Create a test user
    user = User(
        google_sub="refresh-test-sub",
        email="refresh@example.com",
        name="Refresh Test",
        email_verified=True,
    )
    db_session.add(user)
    await db_session.flush()

    # Create an initial refresh token
    raw_token = create_refresh_token()
    family_id = str(uuid4())

    old_record = RefreshToken(
        user_id=user.id,
        token_hash=hash_refresh_token(raw_token),
        family_id=family_id,
        expires_at=datetime.now(timezone.utc) + timedelta(days=7),
    )
    db_session.add(old_record)
    await db_session.commit()
    await db_session.refresh(old_record)

    old_record_id = old_record.id

    # Send the initial refresh token
    client.cookies.set("refresh_token", raw_token)

    response = await client.post("/auth/refresh")

    assert response.status_code == 200
    assert response.json()["message"] == "Tokens refreshed successfully."

    # Verify the old token was revoked
    await db_session.refresh(old_record)
    assert old_record.revoked_at is not None

    # Verify the replacement token exists in the database
    new_raw_token = response.cookies.get("refresh_token")
    assert new_raw_token is not None
    assert new_raw_token != raw_token

    result = await db_session.execute(
        select(RefreshToken).where(
            RefreshToken.token_hash == hash_refresh_token(new_raw_token)
        )
    )
    new_record = result.scalar_one_or_none()

    assert new_record is not None
    assert new_record.family_id == family_id
    assert new_record.user_id == user.id
    assert old_record.replaced_by == new_record.id

    # Verify the new access token works
    me_response = await client.get("/auth/me")
    assert me_response.status_code == 200
    assert me_response.json()["id"] == user.id

@pytest.mark.asyncio
async def test_refresh_token_reuse_revokes_family(client, db_session):
    # Create a test user
    user = User(
        google_sub="reuse-test-sub",
        email="reuse@example.com",
        name="Reuse Test",
        email_verified=True,
    )
    db_session.add(user)
    await db_session.flush()

    family_id = str(uuid4())
    now = datetime.now(timezone.utc)

    # Create an already-revoked token (old token)
    old_raw_token = create_refresh_token()

    old_record = RefreshToken(
        user_id=user.id,
        token_hash=hash_refresh_token(old_raw_token),
        family_id=family_id,
        expires_at=now + timedelta(days=7),
        revoked_at=now,
    )

    # Create an active replacement token
    active_raw_token = create_refresh_token()

    active_record = RefreshToken(
        user_id=user.id,
        token_hash=hash_refresh_token(active_raw_token),
        family_id=family_id,
        expires_at=now + timedelta(days=7),
    )

    other_family_record = RefreshToken(
    user_id=user.id,
    token_hash=hash_refresh_token(create_refresh_token()),
    family_id=str(uuid4()),
    expires_at=now + timedelta(days=7),
    )

    db_session.add_all([
        old_record,
        active_record,
        other_family_record,
    ])

    await db_session.commit()

    # Simulate someone reusing the old token
    client.cookies.set("refresh_token", old_raw_token)

    response = await client.post("/auth/refresh")

    assert response.status_code == 401
    assert response.json()["detail"] == (
        "Refresh token reuse detected. Please log in again."
    )

    # Verify that the active token in the same family was revoked
    await db_session.refresh(active_record)
    assert active_record.revoked_at is not None

    # Verify all tokens in the compromised family are revoked.
    result = await db_session.execute(
        select(RefreshToken).where(
            RefreshToken.family_id == family_id
        )
    )
    family_records = result.scalars().all()

    assert all(record.revoked_at is not None for record in family_records)

    # Verify a different token family remains active.
    await db_session.refresh(other_family_record)
    assert other_family_record.revoked_at is None

@pytest.mark.asyncio
async def test_refresh_without_cookie_returns_401(client):
    response = await client.post("/auth/refresh")

    assert response.status_code == 401

@pytest.mark.asyncio
async def test_refresh_with_invalid_token_returns_401(client):
    client.cookies.set("refresh_token", "invalid-refresh-token")

    response = await client.post("/auth/refresh")

    assert response.status_code == 401

@pytest.mark.asyncio
async def test_logout_revokes_refresh_token_and_clears_cookies(
    client, db_session
):
    user = User(
        google_sub="logout-test-sub",
        email="logout@example.com",
        name="Logout Test",
        email_verified=True,
    )
    db_session.add(user)
    await db_session.flush()

    raw_token = create_refresh_token()

    refresh_record = RefreshToken(
        user_id=user.id,
        token_hash=hash_refresh_token(raw_token),
        family_id=str(uuid4()),
        expires_at=datetime.now(timezone.utc) + timedelta(days=7),
    )
    db_session.add(refresh_record)
    await db_session.commit()
    await db_session.refresh(refresh_record)

    client.cookies.set("refresh_token", raw_token)
    client.cookies.set("access_token", create_access_token(user.id))

    response = await client.post("/auth/logout")

    assert response.status_code == 200

    await db_session.refresh(refresh_record)
    assert refresh_record.revoked_at is not None

    set_cookie_headers = response.headers.get_list("set-cookie")
    assert any("access_token" in cookie and "Max-Age=0" in cookie
               for cookie in set_cookie_headers)
    assert any("refresh_token" in cookie and "Max-Age=0" in cookie
               for cookie in set_cookie_headers)

@pytest.mark.asyncio
async def test_me_rejects_expired_access_token(client):
    now = datetime.now(timezone.utc)

    payload = {
        "sub": "1",
        "iss": settings.jwt_issuer,
        "aud": settings.jwt_audience,
        "iat": now - timedelta(minutes=20),
        "exp": now - timedelta(minutes=5),
        "jti": str(uuid4()),
        "token_type": "access",
    }

    expired_token = jwt.encode(
        payload,
        settings.jwt_secret_key.get_secret_value(),
        algorithm=settings.jwt_algorithm,
    )

    client.cookies.set("access_token", expired_token)

    response = await client.get("/auth/me")

    assert response.status_code == 401
    assert response.json() == {
        "detail": "Invalid or expired access token."
    }