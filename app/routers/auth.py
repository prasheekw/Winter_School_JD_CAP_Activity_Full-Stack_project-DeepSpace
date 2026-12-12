from fastapi import APIRouter, Request, Depends, HTTPException, Response
from authlib.integrations.base_client.errors import OAuthError
from sqlalchemy import select, update
from sqlalchemy.ext.asyncio import AsyncSession
from app.core.config import settings
from app.core.security import oauth, create_access_token, create_refresh_token, hash_refresh_token
from app.db.models import User, RefreshToken
from app.db.database import get_db
from datetime import datetime, timedelta, timezone
from uuid import uuid4
from app.core.dependencies import get_current_user
import logging
from fastapi.responses import RedirectResponse

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/auth", tags=["Authentication"])

@router.get("/login")
async def login(request: Request):
    redirect_uri = settings.google_redirect_uri

    return await oauth.google.authorize_redirect(request, redirect_uri, prompt="select_account")

@router.get("/google/callback")
async def google_callback(request: Request,db: AsyncSession = Depends(get_db)):
    try:
        token = await oauth.google.authorize_access_token(request)

    except OAuthError as exc:
        logger.exception("Google OAuth callback failed")
        raise HTTPException(
            status_code=400,
            detail="Google authentication failed.",
        ) from exc

    user_info = token.get("userinfo")

    if not user_info:
        raise HTTPException(
            status_code=400,
            detail="Could not retrieve Google user information.",
        )

    google_sub = user_info.get("sub")
    email = user_info.get("email")
    email_verified = user_info.get("email_verified", False)

    if not google_sub or not email or not email_verified:
        raise HTTPException(
            status_code=400,
            detail="Google account information is incomplete or unverified.",
        )

    result = await db.execute(
        select(User).where(User.google_sub == google_sub)
    )
    user = result.scalar_one_or_none()

    if user is None:
        result = await db.execute(
            select(User).where(User.email == email)
        )
        user = result.scalar_one_or_none()

    if user is None:
        user = User(
            google_sub=google_sub,
            email=email,
            name=user_info.get("name") or email,
            profile_picture=user_info.get("picture"),
            email_verified=True,
        )
        db.add(user)
    else:
        user.google_sub = google_sub
        user.email = email
        user.name = user_info.get("name") or user.name
        user.profile_picture = user_info.get("picture")
        user.email_verified = True

    await db.flush()

    # Generate application tokens
    access_token = create_access_token(user.id)
    raw_refresh_token = create_refresh_token()

    # Store only the refresh token hash
    refresh_record = RefreshToken(
        user_id=user.id,
        token_hash=hash_refresh_token(raw_refresh_token),
        family_id=str(uuid4()),
        expires_at=datetime.now(timezone.utc)
        + timedelta(days=settings.refresh_token_expire_days),
    )

    db.add(refresh_record)

    await db.commit()
    await db.refresh(user)


    # Redirect back to the frontend after successful authentication
    redirect_response = RedirectResponse(
        url=settings.frontend_url,
        status_code=302
    )

    # Send tokens through HttpOnly cookies
    redirect_response.set_cookie(
        key="access_token",
        value=access_token,
        httponly=True,
        secure=settings.cookie_secure,
        samesite=settings.cookie_samesite,
        max_age=settings.access_token_expiration_minutes * 60,
        path="/",
    )

    redirect_response.set_cookie(
        key="refresh_token",
        value=raw_refresh_token,
        httponly=True,
        secure=settings.cookie_secure,
        samesite=settings.cookie_samesite,
        max_age=settings.refresh_token_expire_days * 24 * 60 * 60,
        path="/auth",
    )

    return redirect_response



@router.post("/refresh")
async def refresh_access_token(request: Request, response: Response, db: AsyncSession = Depends(get_db)):
    raw_token = request.cookies.get("refresh_token")

    if not raw_token:
        raise HTTPException(
            status_code=401,
            detail="Refresh token missing.",
        )

    token_hash = hash_refresh_token(raw_token)

    # Find and lock the refresh token record
    result = await db.execute(
        select(RefreshToken)
        .where(RefreshToken.token_hash == token_hash)
        .with_for_update()
    )
    old_token = result.scalar_one_or_none()

    if old_token is None:
        raise HTTPException(
            status_code=401,
            detail="Invalid refresh token.",
        )

    now = datetime.now(timezone.utc)

    # Detect reuse of an already-revoked token
    if old_token.revoked_at is not None:
        await db.execute(
            update(RefreshToken)
            .where(
                RefreshToken.family_id == old_token.family_id,
                RefreshToken.revoked_at.is_(None),
            )
            .values(revoked_at=now)
        )

        await db.commit()

        raise HTTPException(
            status_code=401,
            detail="Refresh token reuse detected. Please log in again.",
        )

    # Check expiration
    if old_token.expires_at <= now:
        old_token.revoked_at = now
        await db.commit()

        raise HTTPException(
            status_code=401,
            detail="Refresh token expired.",
        )

    # Retrieve the associated user
    user = await db.get(User, old_token.user_id)

    if user is None:
        old_token.revoked_at = now
        await db.commit()

        raise HTTPException(
            status_code=401,
            detail="User account not found.",
        )

    # Generate replacement tokens
    new_access_token = create_access_token(user.id)
    new_raw_refresh_token = create_refresh_token()

    new_token = RefreshToken(
        user_id=user.id,
        token_hash=hash_refresh_token(new_raw_refresh_token),
        family_id=old_token.family_id,
        expires_at=now + timedelta(
            days=settings.refresh_token_expire_days
        ),
    )

    db.add(new_token)

    # Generate the new database ID before referencing it
    await db.flush()

    # Revoke the previous token and link its replacement
    old_token.revoked_at = now
    old_token.replaced_by = new_token.id

    await db.commit()

    # Update browser cookies
    response.set_cookie(
        key="access_token",
        value=new_access_token,
        httponly=True,
        secure=settings.cookie_secure,
        samesite=settings.cookie_samesite,
        max_age=settings.access_token_expiration_minutes * 60,
        path="/",
    )

    response.set_cookie(
        key="refresh_token",
        value=new_raw_refresh_token,
        httponly=True,
        secure=settings.cookie_secure,
        samesite=settings.cookie_samesite,
        max_age=settings.refresh_token_expire_days * 24 * 60 * 60,
        path="/auth",
    )

    return {"message": "Tokens refreshed successfully."}


@router.post("/logout")
async def logout(request: Request, response: Response, db: AsyncSession = Depends(get_db)):
    raw_token = request.cookies.get("refresh_token")

    if raw_token:
        token_hash = hash_refresh_token(raw_token)

        result = await db.execute(
            select(RefreshToken).where(
                RefreshToken.token_hash == token_hash
            )
        )

        refresh_record = result.scalar_one_or_none()

        if refresh_record and refresh_record.revoked_at is None:
            refresh_record.revoked_at = datetime.now(timezone.utc)
            await db.commit()

    response.delete_cookie(
        key="access_token",
        path="/",
        httponly=True,
        secure=settings.cookie_secure,
        samesite=settings.cookie_samesite,
    )

    response.delete_cookie(
        key="refresh_token",
        path="/auth",
        httponly=True,
        secure=settings.cookie_secure,
        samesite=settings.cookie_samesite,
    )

    return {"message": "Logged out successfully."}

@router.get("/me")
async def get_me(current_user: User = Depends(get_current_user),):
    return {
        "id": current_user.id,
        "email": current_user.email,
        "name": current_user.name,
        "profile_picture": current_user.profile_picture,
        "email_verified": current_user.email_verified,
    }