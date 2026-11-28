"""Tipos de coluna personalizados."""

from datetime import UTC, datetime

from sqlalchemy import DateTime
from sqlalchemy.types import TypeDecorator


class DataHoraUTC(TypeDecorator):
    """Data e hora sempre gravadas em UTC e devolvidas com fuso (``…Z`` no JSON).

    O SQLite não guarda fuso horário: sem este tipo, um horário de Recife seria
    gravado como se fosse UTC e voltaria 3 horas errado no navegador.
    """

    impl = DateTime(timezone=True)
    cache_ok = True

    def process_bind_param(self, valor: datetime | None, _dialeto) -> datetime | None:
        if valor is None:
            return None
        if valor.tzinfo is None:
            valor = valor.replace(tzinfo=UTC)
        return valor.astimezone(UTC)

    def process_result_value(self, valor: datetime | None, _dialeto) -> datetime | None:
        if valor is None:
            return None
        return valor.replace(tzinfo=UTC) if valor.tzinfo is None else valor.astimezone(UTC)
