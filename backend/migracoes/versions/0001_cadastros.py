"""Cadastros: filiais e fornecedores.

Revisão: 0001
Anterior: nenhuma
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "0001"
down_revision: str | Sequence[str] | None = None
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def _datas() -> list[sa.Column]:
    return [
        sa.Column("criado_em", sa.DateTime(timezone=True), nullable=False),
        sa.Column("atualizado_em", sa.DateTime(timezone=True), nullable=False),
    ]


def upgrade() -> None:
    op.create_table(
        "filiais",
        sa.Column("id", sa.String(40), primary_key=True),
        sa.Column("sigla", sa.String(6), nullable=False),
        sa.Column("nome", sa.String(80), nullable=False),
        sa.Column("cnpj", sa.String(14), nullable=True),
        sa.Column("cidade", sa.String(60), nullable=False),
        sa.Column("uf", sa.String(2), nullable=False),
        sa.Column("ativa", sa.Boolean(), nullable=False),
        *_datas(),
        sa.UniqueConstraint("sigla", name="uq_filiais_sigla"),
        sa.UniqueConstraint("cnpj", name="uq_filiais_cnpj"),
    )
    op.create_table(
        "fornecedores",
        sa.Column("id", sa.String(40), primary_key=True),
        sa.Column("nome", sa.String(120), nullable=False),
        sa.Column("nome_padronizado", sa.String(20), nullable=False),
        sa.Column("cnpj", sa.String(14), nullable=True),
        sa.Column("ativo", sa.Boolean(), nullable=False),
        *_datas(),
        sa.UniqueConstraint("nome_padronizado", name="uq_fornecedores_nome_padronizado"),
        sa.UniqueConstraint("cnpj", name="uq_fornecedores_cnpj"),
    )


def downgrade() -> None:
    op.drop_table("fornecedores")
    op.drop_table("filiais")
