"""Conexão com o banco de dados (SQLAlchemy 2).

Em desenvolvimento usamos SQLite; em produção basta trocar ``DATABASE_URL``
para PostgreSQL. Nenhum outro arquivo precisa mudar.
"""

from collections.abc import Iterator

from sqlalchemy import Engine, MetaData, create_engine, event, text
from sqlalchemy.orm import DeclarativeBase, Session, sessionmaker
from sqlalchemy.pool import StaticPool

from app.core.config import obter_configuracoes

# Nomes previsíveis para índices e restrições (as migrações usam os mesmos nomes).
CONVENCAO_DE_NOMES = {
    "ix": "ix_%(table_name)s_%(column_0_name)s",
    "uq": "uq_%(table_name)s_%(column_0_name)s",
    "fk": "fk_%(table_name)s_%(column_0_name)s_%(referred_table_name)s",
    "pk": "pk_%(table_name)s",
}


class Base(DeclarativeBase):
    """Classe base de todas as tabelas."""

    metadata = MetaData(naming_convention=CONVENCAO_DE_NOMES)


def criar_engine(url: str) -> Engine:
    if not url.startswith("sqlite"):
        return create_engine(url, pool_pre_ping=True)

    opcoes: dict = {"connect_args": {"check_same_thread": False}}
    if url in ("sqlite://", "sqlite:///:memory:"):
        # Banco em memória (testes): uma única conexão compartilhada.
        opcoes["poolclass"] = StaticPool
    engine = create_engine(url, **opcoes)

    @event.listens_for(engine, "connect")
    def ativar_chaves_estrangeiras(conexao, _registro):  # pragma: no cover - detalhe do SQLite
        cursor = conexao.cursor()
        cursor.execute("PRAGMA foreign_keys=ON")
        cursor.close()

    return engine


engine = criar_engine(obter_configuracoes().url_banco)
SessaoLocal = sessionmaker(bind=engine, autoflush=False, expire_on_commit=False)


def obter_sessao() -> Iterator[Session]:
    """Dependência do FastAPI: abre uma sessão por requisição e fecha ao final."""
    with SessaoLocal() as sessao:
        yield sessao


def banco_disponivel(sessao: Session) -> bool:
    try:
        sessao.execute(text("SELECT 1"))
        return True
    except Exception:  # noqa: BLE001 - qualquer falha significa banco indisponível
        return False
