from datetime import date, datetime

from sqlalchemy import Date, ForeignKey, Integer, String, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column

from app.db.sessao import Base
from app.modelos.comum import ID, agora, novo_id
from app.modelos.tipos import DataHoraUTC


class Documento(Base):
    """Nota fiscal recebida, com a classificação e o arquivo renomeado.

    ``filial`` e ``fornecedor`` guardam a SIGLA e o NOME PADRONIZADO (o que vai no
    nome do arquivo), como no frontend. Por isso esses valores ficam travados no
    cadastro depois que há documentos com eles.
    """

    __tablename__ = "documentos"
    __table_args__ = (UniqueConstraint("numero_nf", "fornecedor", name="uq_documentos_numero_nf_fornecedor"),)

    id: Mapped[str] = mapped_column(ID, primary_key=True, default=lambda: novo_id("doc"))

    # A — Identificação da nota
    numero_nf: Mapped[str] = mapped_column(String(15))
    fornecedor: Mapped[str] = mapped_column(String(20), index=True)
    cnpj_emitente: Mapped[str | None] = mapped_column(String(14))
    data_emissao: Mapped[date | None] = mapped_column(Date)
    chave_acesso: Mapped[str | None] = mapped_column(String(44), unique=True)

    # B a F — Classificação
    cnpj_destinatario: Mapped[str | None] = mapped_column(String(14))
    filial: Mapped[str | None] = mapped_column(String(6), index=True)
    departamento: Mapped[str | None] = mapped_column(String(3))
    tipo_referencia: Mapped[str | None] = mapped_column(String(3))
    numero_referencia: Mapped[str | None] = mapped_column(String(12))
    pagamento: Mapped[str | None] = mapped_column(String(2))
    vencimento: Mapped[date | None] = mapped_column(Date, index=True)

    # Leitura automática (rastreabilidade): de onde vieram os dados
    origem_dados: Mapped[str | None] = mapped_column(String(10))  # xml | pdf | manual
    campos_lidos: Mapped[int] = mapped_column(Integer, default=0)
    campos_sugeridos: Mapped[int] = mapped_column(Integer, default=0)

    # Arquivo
    arquivo_nome_original: Mapped[str] = mapped_column(String(255))
    arquivo_extensao: Mapped[str] = mapped_column(String(10))
    arquivo_tamanho: Mapped[int] = mapped_column(Integer)
    arquivo_sha256: Mapped[str | None] = mapped_column(String(64), unique=True)
    # Caminho relativo à pasta de armazenamento. Vazio nos dados demonstrativos (sem arquivo físico).
    arquivo_caminho: Mapped[str | None] = mapped_column(String(500))

    # Renomeação
    nome_final: Mapped[str | None] = mapped_column(String(255))
    versao_nomenclatura: Mapped[int | None] = mapped_column(ForeignKey("modelos_nomenclatura.versao"))
    pasta_destino: Mapped[str | None] = mapped_column(String(120))

    # Situação
    status: Mapped[str] = mapped_column(String(20), index=True)
    observacao: Mapped[str | None] = mapped_column(String(200))
    recebido_em: Mapped[datetime] = mapped_column(DataHoraUTC, default=agora, index=True)
    processado_em: Mapped[datetime | None] = mapped_column(DataHoraUTC)
    responsavel: Mapped[str | None] = mapped_column(String(120))
    lote_id: Mapped[str | None] = mapped_column(ForeignKey("lotes.id"), index=True)
