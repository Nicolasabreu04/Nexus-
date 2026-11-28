"""Usuários, perfis e sessões de login.

Revisão: 0005
Anterior: 0004
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "0005"
down_revision: str | Sequence[str] | None = "0004"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None

DATA_HORA = sa.DateTime(timezone=True)


def upgrade() -> None:
    op.create_table(
        "usuarios",
        sa.Column("id", sa.String(40), primary_key=True),
        sa.Column("nome", sa.String(120), nullable=False),
        sa.Column("email", sa.String(160), nullable=False),
        sa.Column("cargo", sa.String(80), nullable=True),
        sa.Column("perfil", sa.String(20), nullable=False),
        sa.Column("senha_hash", sa.String(200), nullable=False),
        sa.Column("ativo", sa.Boolean(), nullable=False),
        sa.Column("deve_trocar_senha", sa.Boolean(), nullable=False),
        sa.Column("tentativas_falhas", sa.Integer(), nullable=False),
        sa.Column("bloqueado_ate", DATA_HORA, nullable=True),
        sa.Column("ultimo_acesso_em", DATA_HORA, nullable=True),
        sa.Column("criado_em", DATA_HORA, nullable=False),
        sa.Column("atualizado_em", DATA_HORA, nullable=False),
        sa.UniqueConstraint("email", name="uq_usuarios_email"),
    )
    op.create_table(
        "sessoes",
        sa.Column("token_hash", sa.String(64), primary_key=True),
        sa.Column(
            "usuario_id",
            sa.String(40),
            sa.ForeignKey("usuarios.id", name="fk_sessoes_usuario_id_usuarios"),
            nullable=False,
        ),
        sa.Column("criada_em", DATA_HORA, nullable=False),
        sa.Column("expira_em", DATA_HORA, nullable=False),
    )
    op.create_index("ix_sessoes_usuario_id", "sessoes", ["usuario_id"])


def downgrade() -> None:
    op.drop_table("sessoes")
    op.drop_table("usuarios")
