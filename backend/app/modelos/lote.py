from datetime import datetime

from sqlalchemy import Integer, String
from sqlalchemy.orm import Mapped, mapped_column

from app.db.sessao import Base
from app.modelos.comum import ID, agora, novo_id
from app.modelos.tipos import DataHoraUTC


class Lote(Base):
    """Envio de várias notas de uma vez. Os documentos registrados apontam para o lote,
    o que permite baixar depois, num ZIP, todos os arquivos já renomeados."""

    __tablename__ = "lotes"

    id: Mapped[str] = mapped_column(ID, primary_key=True, default=lambda: novo_id("lot"))
    criado_em: Mapped[datetime] = mapped_column(DataHoraUTC, default=agora)
    criado_por: Mapped[str] = mapped_column(String(120))
    total_arquivos: Mapped[int] = mapped_column(Integer)
    total_registrados: Mapped[int] = mapped_column(Integer)
