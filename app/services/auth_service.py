from datetime import datetime, timedelta, timezone
from typing import Optional, Tuple
import secrets

from jose import JWTError, jwt
from passlib.context import CryptContext
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.config.settings import settings
from app.models.models import User, RefreshToken, StudentProfile, TeacherProfile, UserSettings
from app.schemas.schemas import RegisterRequest, LoginRequest
from app.database.redis_client import cache
from app.utils.email import send_verification_email, send_reset_email

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")


def hash_password(password: str) -> str:
    return pwd_context.hash(password)


def verify_password(plain: str, hashed: str) -> bool:
    return pwd_context.verify(plain, hashed)


def create_access_token(data: dict) -> str:
    payload = data.copy()
    payload["exp"] = datetime.now(timezone.utc) + timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
    payload["type"] = "access"
    return jwt.encode(payload, settings.SECRET_KEY, algorithm=settings.ALGORITHM)


def create_refresh_token_str() -> str:
    return secrets.token_urlsafe(64)


def decode_token(token: str) -> dict:
    return jwt.decode(token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM])


async def register_user(db: AsyncSession, data: RegisterRequest) -> User:
    result = await db.execute(select(User).where(User.email == data.email))
    if result.scalar_one_or_none():
        raise ValueError("Email already registered")

    verification_token = secrets.token_urlsafe(32)
    user = User(
        name=data.name,
        email=data.email,
        hashed_password=hash_password(data.password),
        role=data.role,
        college=data.college,
        department=data.department,
        verification_token=verification_token,
    )
    db.add(user)
    await db.flush()

    if data.role == "student":
        db.add(StudentProfile(user_id=user.id))
    elif data.role == "teacher":
        db.add(TeacherProfile(user_id=user.id))

    db.add(UserSettings(user_id=user.id))
    await db.commit()
    await db.refresh(user)

    try:
        await send_verification_email(user.email, user.name, verification_token)
    except Exception:
        pass

    return user


async def login_user(db: AsyncSession, data: LoginRequest) -> Tuple[User, str, str]:
    result = await db.execute(select(User).where(User.email == data.email))
    user = result.scalar_one_or_none()

    if not user or not verify_password(data.password, user.hashed_password):
        raise ValueError("Invalid credentials")
    if not user.is_active:
        raise ValueError("Account is disabled")

    access_token = create_access_token({"sub": user.id, "role": user.role, "email": user.email})
    refresh_token_str = create_refresh_token_str()

    rt = RefreshToken(
        user_id=user.id,
        token=refresh_token_str,
        expires_at=datetime.now(timezone.utc) + timedelta(days=settings.REFRESH_TOKEN_EXPIRE_DAYS),
    )
    db.add(rt)
    await db.commit()

    await cache.set(f"user:{user.id}", {
        "id": user.id, "role": user.role, "email": user.email, "name": user.name
    }, ttl=settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60)

    return user, access_token, refresh_token_str


async def refresh_access_token(db: AsyncSession, refresh_token: str) -> Tuple[str, str]:
    result = await db.execute(
        select(RefreshToken).where(
            RefreshToken.token == refresh_token,
            RefreshToken.is_revoked == False,
            RefreshToken.expires_at > datetime.now(timezone.utc),
        )
    )
    rt = result.scalar_one_or_none()
    if not rt:
        raise ValueError("Invalid or expired refresh token")

    rt.is_revoked = True
    new_rt_str = create_refresh_token_str()
    new_rt = RefreshToken(
        user_id=rt.user_id,
        token=new_rt_str,
        expires_at=datetime.now(timezone.utc) + timedelta(days=settings.REFRESH_TOKEN_EXPIRE_DAYS),
    )
    db.add(new_rt)

    result2 = await db.execute(select(User).where(User.id == rt.user_id))
    user = result2.scalar_one()
    new_access = create_access_token({"sub": user.id, "role": user.role, "email": user.email})

    await db.commit()
    return new_access, new_rt_str


async def get_current_user(token: str, db: AsyncSession) -> User:
    try:
        cached = await cache.get(f"token:{token[:20]}")
        if cached:
            result = await db.execute(select(User).where(User.id == cached["id"]))
            user = result.scalar_one_or_none()
            if user and user.is_active:
                return user

        payload = decode_token(token)
        user_id: str = payload.get("sub")
        if not user_id:
            raise ValueError("Invalid token")

        result = await db.execute(select(User).where(User.id == user_id))
        user = result.scalar_one_or_none()
        if not user or not user.is_active:
            raise ValueError("User not found or inactive")
        return user
    except JWTError:
        raise ValueError("Could not validate token")


async def forgot_password(db: AsyncSession, email: str) -> bool:
    result = await db.execute(select(User).where(User.email == email))
    user = result.scalar_one_or_none()
    if not user:
        return True

    reset_token = secrets.token_urlsafe(32)
    user.reset_token = reset_token
    user.reset_token_expiry = datetime.now(timezone.utc) + timedelta(hours=1)
    await db.commit()

    try:
        await send_reset_email(user.email, user.name, reset_token)
    except Exception:
        pass
    return True


async def reset_password(db: AsyncSession, token: str, new_password: str) -> bool:
    result = await db.execute(
        select(User).where(
            User.reset_token == token,
            User.reset_token_expiry > datetime.now(timezone.utc),
        )
    )
    user = result.scalar_one_or_none()
    if not user:
        raise ValueError("Invalid or expired reset token")

    user.hashed_password = hash_password(new_password)
    user.reset_token = None
    user.reset_token_expiry = None
    await db.commit()
    return True


async def verify_email(db: AsyncSession, token: str) -> bool:
    result = await db.execute(select(User).where(User.verification_token == token))
    user = result.scalar_one_or_none()
    if not user:
        raise ValueError("Invalid verification token")

    user.is_verified = True
    user.verification_token = None
    await db.commit()
    return True
