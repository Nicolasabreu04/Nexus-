"""Número do contrato no cadastro do fornecedor.

Revisão: 0004
Anterior: 0003
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "0004"
down_revision: str | Sequence[str] | None = "0003"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    with op.batch_alter_table("fornecedores") as tabela:
        tabela.add_column(sa.Column("numero_contrato", sa.String(12), nullable=True))


def downgrade() -> None:
    with op.batch_alter_table("fornecedores") as tabela:
        tabela.drop_column("numero_contrato")
