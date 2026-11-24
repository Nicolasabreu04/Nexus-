"""Aplica as migrações do Alembic a partir do código (ao iniciar a API e nos testes)."""

from alembic import command
from alembic.config import Config
from sqlalchemy import Engine

from app.core.config import PASTA_BACKEND


def aplicar_migracoes(engine: Engine) -> None:
    """Leva o banco até a versão mais recente (``alembic upgrade head``)."""
    config = Config(str(PASTA_BACKEND / "alembic.ini"))
    config.set_main_option("script_location", str(PASTA_BACKEND / "migracoes"))
    with engine.begin() as conexao:
        config.attributes["connection"] = conexao
        command.upgrade(config, "head")
