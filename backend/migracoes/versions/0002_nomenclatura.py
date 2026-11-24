"""Layout da renomeação, versionado. Já cria a versão 1 com o padrão oficial do projeto.

Revisão: 0002
Anterior: 0001
"""

from collections.abc import Sequence
from datetime import UTC, datetime

import sqlalchemy as sa
from alembic import op

revision: str = "0002"
down_revision: str | Sequence[str] | None = "0001"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    tabela = op.create_table(
        "modelos_nomenclatura",
        sa.Column("versao", sa.Integer(), primary_key=True, autoincrement=False),
        sa.Column("segmentos", sa.JSON(), nullable=False),
        sa.Column("separador", sa.String(1), nullable=False),
        sa.Column("prefixo_nf", sa.String(5), nullable=False),
        sa.Column("formato_vencimento", sa.String(10), nullable=False),
        sa.Column("criado_em", sa.DateTime(timezone=True), nullable=False),
        sa.Column("criado_por", sa.String(120), nullable=True),
    )
    # Padrão oficial: SSA-NF123456-FRAPORT-OPE-OC987654-BB-30.11.2026.pdf
    op.bulk_insert(
        tabela,
        [
            {
                "versao": 1,
                "segmentos": [
                    "filial",
                    "numeroNf",
                    "fornecedor",
                    "departamento",
                    "referencia",
                    "pagamento",
                    "vencimento",
                ],
                "separador": "-",
                "prefixo_nf": "NF",
                "formato_vencimento": "DD.MM.AAAA",
                "criado_em": datetime.now(UTC),
                "criado_por": None,
            }
        ],
    )


def downgrade() -> None:
    op.drop_table("modelos_nomenclatura")
