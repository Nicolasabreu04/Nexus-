from sqlalchemy import Boolean, String
from sqlalchemy.orm import Mapped, mapped_column

from app.db.sessao import Base
from app.modelos.comum import ID, ComDatas, novo_id


class Filial(ComDatas, Base):
    """Unidade da empresa. A sigla entra no nome do arquivo e na pasta de destino.

    Filiais não são excluídas, apenas desativadas, para que os documentos já
    registrados continuem apontando para uma filial existente.
    """

    __tablename__ = "filiais"

    id: Mapped[str] = mapped_column(ID, primary_key=True, default=lambda: novo_id("fil"))
    sigla: Mapped[str] = mapped_column(String(6), unique=True)
    nome: Mapped[str] = mapped_column(String(80))
    cnpj: Mapped[str | None] = mapped_column(String(14), unique=True)  # vários NULL são permitidos
    cidade: Mapped[str] = mapped_column(String(60))
    uf: Mapped[str] = mapped_column(String(2))
    ativa: Mapped[bool] = mapped_column(Boolean, default=True)
