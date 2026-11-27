from sqlalchemy.ext.asyncio import AsyncSession, create_async_engine, async_sessionmaker
from sqlalchemy.orm import DeclarativeBase
from sqlalchemy import MetaData, event
import os

# Resolve the database URL: prefer env-configured URL, fall back to local SQLite
def _resolve_db_url() -> dict:
    """Resolve database URL from environment, defaulting to local SQLite."""
    try:
        from app.config.settings import settings
        url = settings.DATABASE_URL
        # If it's PostgreSQL but we're in dev without PG, fall back to SQLite
        if url.startswith("postgresql"):
            # Check if we want to force SQLite (useful for local dev without Docker)
            use_sqlite = os.environ.get("USE_SQLITE", "true").lower() in ("1", "true", "yes")
            if use_sqlite:
                return {"url": "sqlite+aiosqlite:///./mindsync.db", "kwargs": {"connect_args": {"check_same_thread": False}}}
            return {"url": url, "kwargs": {}}
        elif url.startswith("sqlite"):
            return {"url": url, "kwargs": {"connect_args": {"check_same_thread": False}}}
        return {"url": url, "kwargs": {}}
    except Exception:
        return {"url": "sqlite+aiosqlite:///./mindsync.db", "kwargs": {"connect_args": {"check_same_thread": False}}}


convention = {
    "ix": "ix_%(column_0_label)s",
    "uq": "uq_%(table_name)s_%(column_0_name)s",
    "ck": "ck_%(table_name)s_%(constraint_name)s",
    "fk": "fk_%(table_name)s_%(column_0_name)s_%(referred_table_name)s",
    "pk": "pk_%(table_name)s",
}

metadata = MetaData(naming_convention=convention)


class Base(DeclarativeBase):
    metadata = metadata


_db_config = _resolve_db_url()
_DB_URL = _db_config["url"]
_DB_KWARGS = _db_config["kwargs"]

engine = create_async_engine(
    _DB_URL,
    echo=False,
    **_DB_KWARGS,
)

AsyncSessionLocal = async_sessionmaker(
    engine,
    class_=AsyncSession,
    expire_on_commit=False,
    autoflush=False,
)


async def get_db() -> AsyncSession:
    async with AsyncSessionLocal() as session:
        try:
            yield session
        except Exception:
            await session.rollback()
            raise
        finally:
            await session.close()


async def init_db():
    """Create all tables. For SQLite, also enables WAL mode for better concurrency."""
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    # Enable WAL mode for SQLite to improve concurrent read performance
    if _DB_URL.startswith("sqlite"):
        async with engine.connect() as conn:
            await conn.execute(__import__("sqlalchemy").text("PRAGMA journal_mode=WAL"))
            await conn.execute(__import__("sqlalchemy").text("PRAGMA foreign_keys=ON"))
            await conn.commit()


async def close_db():
    await engine.dispose()
