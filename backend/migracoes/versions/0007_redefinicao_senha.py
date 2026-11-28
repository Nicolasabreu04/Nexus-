"""Pedidos de "Esqueci a senha" (links de redefinição).

Revisão: 0007
Anterior: 0006
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "0007"
down_revision: str | Sequence[str] | None = "0006"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None

DATA_HORA = sa.DateTime(timezone=True)


def upgrade() -> None:
    op.create_table(
        "redefinicoes_senha",
        sa.Column("token_hash", sa.String(64), primary_key=True),
        sa.Column(
            "usuario_id",
            sa.String(40),
            sa.ForeignKey("usuarios.id", name="fk_redefinicoes_senha_usuario_id_usuarios"),
            nullable=False,
        ),
        sa.Column("criada_em", DATA_HORA, nullable=False),
        sa.Column("expira_em", DATA_HORA, nullable=False),
        sa.Column("usada_em", DATA_HORA, nullable=True),
    )
    op.create_index("ix_redefinicoes_senha_usuario_id", "redefinicoes_senha", ["usuario_id"])


def downgrade() -> None:
    op.drop_table("redefinicoes_senha")
