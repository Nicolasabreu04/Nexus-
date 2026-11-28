"""Notificações lidas por usuário.

Revisão: 0006
Anterior: 0005
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "0006"
down_revision: str | Sequence[str] | None = "0005"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.create_table(
        "notificacoes_lidas",
        sa.Column(
            "usuario_id",
            sa.String(40),
            sa.ForeignKey("usuarios.id", name="fk_notificacoes_lidas_usuario_id_usuarios"),
            primary_key=True,
        ),
        sa.Column("notificacao_id", sa.String(120), primary_key=True),
        sa.Column("lida_em", sa.DateTime(timezone=True), nullable=False),
    )


def downgrade() -> None:
    op.drop_table("notificacoes_lidas")
