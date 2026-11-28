from datetime import datetime

from sqlalchemy import ForeignKey, String
from sqlalchemy.orm import Mapped, mapped_column

from app.db.sessao import Base
from app.modelos.comum import ID, agora, novo_id
from app.modelos.tipos import DataHoraUTC


class Evento(Base):
    """Histórico de processamento (trilha de auditoria).

    Cada operação feita com um documento vira um evento, com uma "fotografia" dos
    dados do documento naquele momento: se o documento mudar depois, o histórico
    continua mostrando o que era verdade quando a operação aconteceu.
    Eventos nunca são editados nem apagados.
    """

    __tablename__ = "eventos"

    id: Mapped[str] = mapped_column(ID, primary_key=True, default=lambda: novo_id("evt"))
    documento_id: Mapped[str] = mapped_column(ForeignKey("documentos.id"), index=True)
    ocorrido_em: Mapped[datetime] = mapped_column(DataHoraUTC, default=agora, index=True)
    operacao: Mapped[str] = mapped_column(String(30))
    resultado: Mapped[str] = mapped_column(String(10))
    detalhe: Mapped[str] = mapped_column(String(300))
    responsavel: Mapped[str] = mapped_column(String(120))

    # Fotografia do documento no momento da operação
    numero_nf: Mapped[str] = mapped_column(String(15))
    nome_documento: Mapped[str] = mapped_column(String(255))
    filial: Mapped[str | None] = mapped_column(String(6))
    departamento: Mapped[str | None] = mapped_column(String(3))
    fornecedor: Mapped[str] = mapped_column(String(20))
