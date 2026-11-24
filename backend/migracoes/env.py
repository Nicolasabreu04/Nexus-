"""Ambiente do Alembic: diz onde está o banco e quais tabelas existem."""

from logging.config import fileConfig

from alembic import context
from sqlalchemy import create_engine

import app.modelos  # noqa: F401 - registra todas as tabelas em Base.metadata
from app.core.config import obter_configuracoes
from app.db.sessao import Base

config = context.config
target_metadata = Base.metadata

# Quando a própria API (ou os testes) aplica as migrações, ela entrega a conexão pronta.
conexao_recebida = config.attributes.get("connection")

if conexao_recebida is None and config.config_file_name is not None:
    fileConfig(config.config_file_name, disable_existing_loggers=False)


def _configurar(conexao) -> None:
    context.configure(
        connection=conexao,
        target_metadata=target_metadata,
        render_as_batch=conexao.dialect.name == "sqlite",  # SQLite não altera colunas sem recriar a tabela
        compare_type=True,
    )
    with context.begin_transaction():
        context.run_migrations()


if context.is_offline_mode():
    context.configure(url=obter_configuracoes().url_banco, target_metadata=target_metadata, literal_binds=True)
    with context.begin_transaction():
        context.run_migrations()
elif conexao_recebida is not None:
    _configurar(conexao_recebida)
else:
    engine = create_engine(obter_configuracoes().url_banco)
    with engine.connect() as conexao:
        _configurar(conexao)
    engine.dispose()
