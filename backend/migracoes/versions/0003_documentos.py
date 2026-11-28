"""Documentos, histórico de processamento (eventos) e lotes.

Revisão: 0003
Anterior: 0002
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "0003"
down_revision: str | Sequence[str] | None = "0002"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None

DATA_HORA = sa.DateTime(timezone=True)


def upgrade() -> None:
    op.create_table(
        "lotes",
        sa.Column("id", sa.String(40), primary_key=True),
        sa.Column("criado_em", DATA_HORA, nullable=False),
        sa.Column("criado_por", sa.String(120), nullable=False),
        sa.Column("total_arquivos", sa.Integer(), nullable=False),
        sa.Column("total_registrados", sa.Integer(), nullable=False),
    )

    op.create_table(
        "documentos",
        sa.Column("id", sa.String(40), primary_key=True),
        sa.Column("numero_nf", sa.String(15), nullable=False),
        sa.Column("fornecedor", sa.String(20), nullable=False),
        sa.Column("cnpj_emitente", sa.String(14), nullable=True),
        sa.Column("data_emissao", sa.Date(), nullable=True),
        sa.Column("chave_acesso", sa.String(44), nullable=True),
        sa.Column("cnpj_destinatario", sa.String(14), nullable=True),
        sa.Column("filial", sa.String(6), nullable=True),
        sa.Column("departamento", sa.String(3), nullable=True),
        sa.Column("tipo_referencia", sa.String(3), nullable=True),
        sa.Column("numero_referencia", sa.String(12), nullable=True),
        sa.Column("pagamento", sa.String(2), nullable=True),
        sa.Column("vencimento", sa.Date(), nullable=True),
        sa.Column("origem_dados", sa.String(10), nullable=True),
        sa.Column("campos_lidos", sa.Integer(), nullable=False),
        sa.Column("campos_sugeridos", sa.Integer(), nullable=False),
        sa.Column("arquivo_nome_original", sa.String(255), nullable=False),
        sa.Column("arquivo_extensao", sa.String(10), nullable=False),
        sa.Column("arquivo_tamanho", sa.Integer(), nullable=False),
        sa.Column("arquivo_sha256", sa.String(64), nullable=True),
        sa.Column("arquivo_caminho", sa.String(500), nullable=True),
        sa.Column("nome_final", sa.String(255), nullable=True),
        sa.Column(
            "versao_nomenclatura",
            sa.Integer(),
            sa.ForeignKey("modelos_nomenclatura.versao", name="fk_documentos_versao_nomenclatura_modelos_nomenclatura"),
            nullable=True,
        ),
        sa.Column("pasta_destino", sa.String(120), nullable=True),
        sa.Column("status", sa.String(20), nullable=False),
        sa.Column("observacao", sa.String(200), nullable=True),
        sa.Column("recebido_em", DATA_HORA, nullable=False),
        sa.Column("processado_em", DATA_HORA, nullable=True),
        sa.Column("responsavel", sa.String(120), nullable=True),
        sa.Column(
            "lote_id", sa.String(40), sa.ForeignKey("lotes.id", name="fk_documentos_lote_id_lotes"), nullable=True
        ),
        sa.UniqueConstraint("numero_nf", "fornecedor", name="uq_documentos_numero_nf_fornecedor"),
        sa.UniqueConstraint("chave_acesso", name="uq_documentos_chave_acesso"),
        sa.UniqueConstraint("arquivo_sha256", name="uq_documentos_arquivo_sha256"),
    )
    for coluna in ("fornecedor", "filial", "vencimento", "status", "recebido_em", "lote_id"):
        op.create_index(f"ix_documentos_{coluna}", "documentos", [coluna])

    op.create_table(
        "eventos",
        sa.Column("id", sa.String(40), primary_key=True),
        sa.Column(
            "documento_id",
            sa.String(40),
            sa.ForeignKey("documentos.id", name="fk_eventos_documento_id_documentos"),
            nullable=False,
        ),
        sa.Column("ocorrido_em", DATA_HORA, nullable=False),
        sa.Column("operacao", sa.String(30), nullable=False),
        sa.Column("resultado", sa.String(10), nullable=False),
        sa.Column("detalhe", sa.String(300), nullable=False),
        sa.Column("responsavel", sa.String(120), nullable=False),
        sa.Column("numero_nf", sa.String(15), nullable=False),
        sa.Column("nome_documento", sa.String(255), nullable=False),
        sa.Column("filial", sa.String(6), nullable=True),
        sa.Column("departamento", sa.String(3), nullable=True),
        sa.Column("fornecedor", sa.String(20), nullable=False),
    )
    op.create_index("ix_eventos_documento_id", "eventos", ["documento_id"])
    op.create_index("ix_eventos_ocorrido_em", "eventos", ["ocorrido_em"])


def downgrade() -> None:
    op.drop_table("eventos")
    op.drop_table("documentos")
    op.drop_table("lotes")
