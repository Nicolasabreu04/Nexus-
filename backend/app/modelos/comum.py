"""Colunas comuns a todas as tabelas."""

from datetime import UTC, datetime
from uuid import uuid4

from sqlalchemy import DateTime, String
from sqlalchemy.orm import Mapped, mapped_column


def agora() -> datetime:
    return datetime.now(UTC)


def novo_id(prefixo: str) -> str:
    """Identificador legível, no mesmo estilo do frontend (ex.: ``fil-3f9a1c0b2e``)."""
    return f"{prefixo}-{uuid4().hex[:10]}"


class ComDatas:
    criado_em: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=agora)
    atualizado_em: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=agora, onupdate=agora)


ID = String(40)
