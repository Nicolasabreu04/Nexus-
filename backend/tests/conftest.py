"""Configuração comum dos testes: banco SQLite em memória, isolado do banco real.

Antes de cada teste o banco é recriado pelas MIGRAÇÕES (não por create_all), então
os testes também garantem que as migrações funcionam.
"""

import os

os.environ["AMBIENTE"] = "teste"
os.environ["DATABASE_URL"] = "sqlite:///:memory:"
os.environ["PREPARAR_BANCO_AO_INICIAR"] = "false"

import pytest  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402
from sqlalchemy import text  # noqa: E402

from app.db.dados_demo import inserir_dados_demonstrativos  # noqa: E402
from app.db.migracoes import aplicar_migracoes  # noqa: E402
from app.db.sessao import Base, SessaoLocal, engine  # noqa: E402
from app.main import app  # noqa: E402


@pytest.fixture(autouse=True)
def banco_limpo():
    with engine.begin() as conexao:
        Base.metadata.drop_all(conexao)
        conexao.execute(text("DROP TABLE IF EXISTS alembic_version"))
    aplicar_migracoes(engine)
    with SessaoLocal() as sessao:
        inserir_dados_demonstrativos(sessao)
    yield


@pytest.fixture
def sessao():
    with SessaoLocal() as s:
        yield s


@pytest.fixture
def cliente() -> TestClient:
    with TestClient(app) as c:
        yield c
