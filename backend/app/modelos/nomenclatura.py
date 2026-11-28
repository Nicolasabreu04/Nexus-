from datetime import datetime

from sqlalchemy import JSON, Integer, String
from sqlalchemy.orm import Mapped, mapped_column

from app.db.sessao import Base
from app.modelos.comum import agora
from app.modelos.tipos import DataHoraUTC
from app.regras.nomenclatura import Layout


class ModeloNomenclatura(Base):
    """Uma versão do layout da renomeação.

    Cada alteração cria uma linha nova (a anterior nunca é apagada). O layout vigente
    é o de maior versão. Os documentos guardam a versão com que foram renomeados,
    então os nomes antigos continuam explicáveis depois de uma mudança de layout.
    """

    __tablename__ = "modelos_nomenclatura"

    versao: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=False)
    segmentos: Mapped[list[str]] = mapped_column(JSON)
    separador: Mapped[str] = mapped_column(String(1))
    prefixo_nf: Mapped[str] = mapped_column(String(5))
    formato_vencimento: Mapped[str] = mapped_column(String(10))
    criado_em: Mapped[datetime] = mapped_column(DataHoraUTC, default=agora)
    criado_por: Mapped[str | None] = mapped_column(String(120))

    def como_layout(self) -> Layout:
        return Layout(tuple(self.segmentos), self.separador, self.prefixo_nf, self.formato_vencimento)
