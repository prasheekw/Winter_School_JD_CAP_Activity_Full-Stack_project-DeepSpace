from datetime import datetime, timezone
from uuid import uuid4
from sqlalchemy import String, Text
from sqlalchemy.dialects.postgresql import JSONB, TIMESTAMP
from sqlalchemy.orm import Mapped, mapped_column
from app.db.database import Base

class DiscoveryJob(Base):
    __tablename__ = "discovery_jobs"

    id: Mapped[str] = mapped_column(String(36),primary_key=True,default=lambda: str(uuid4()))

    query: Mapped[str] = mapped_column(String(300),nullable=False)

    source: Mapped[str] = mapped_column(String(20),nullable=False)

    status: Mapped[str] = mapped_column(String(20),nullable=False,default="pending")

    results: Mapped[list[dict] | None] = mapped_column(JSONB,nullable=True)

    error_message: Mapped[str | None] = mapped_column(Text,nullable=True)

    created_at: Mapped[datetime] = mapped_column(TIMESTAMP(timezone=True),nullable=False,default=lambda: datetime.now(timezone.utc))

    completed_at: Mapped[datetime | None] = mapped_column(TIMESTAMP(timezone=True),nullable=True)