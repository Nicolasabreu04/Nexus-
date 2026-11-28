from sqlalchemy import Boolean, String
from sqlalchemy.orm import Mapped, mapped_column

from app.db.sessao import Base
from app.modelos.comum import ID, ComDatas, novo_id


class Fornecedor(ComDatas, Base):
    """Empresa emissora das notas.

    O nome padronizado é o que vai no nome do arquivo (ex.: FRAPORT); por isso é
    único e fica travado depois que há documentos registrados com ele.
    """

    __tablename__ = "fornecedores"

    id: Mapped[str] = mapped_column(ID, primary_key=True, default=lambda: novo_id("for"))
    nome: Mapped[str] = mapped_column(String(120))
    nome_padronizado: Mapped[str] = mapped_column(String(20), unique=True)
    cnpj: Mapped[str | None] = mapped_column(String(14), unique=True)
    # Contrato do fornecedor: quando cadastrado, entra como referência (CTT) das notas lidas.
    # Sem contrato, a referência fica em branco para ser digitada na conferência.
    numero_contrato: Mapped[str | None] = mapped_column(String(12))
    ativo: Mapped[bool] = mapped_column(Boolean, default=True)
