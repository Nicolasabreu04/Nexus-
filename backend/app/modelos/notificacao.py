from datetime import datetime

from sqlalchemy import ForeignKey, String
from sqlalchemy.orm import Mapped, mapped_column

from app.db.sessao import Base
from app.modelos.comum import agora
from app.modelos.tipos import DataHoraUTC


class NotificacaoLida(Base):
    """Quais notificações cada usuário já leu.

    As notificações em si não ficam guardadas: são calculadas a partir da situação dos
    documentos. O id descreve a situação (ex.: "conferencia-18-doc-0255"); se ela muda,
    surge um id novo — e a notificação volta a aparecer como não lida.
    """

    __tablename__ = "notificacoes_lidas"

    usuario_id: Mapped[str] = mapped_column(ForeignKey("usuarios.id"), primary_key=True)
    notificacao_id: Mapped[str] = mapped_column(String(120), primary_key=True)
    lida_em: Mapped[datetime] = mapped_column(DataHoraUTC, default=agora)
