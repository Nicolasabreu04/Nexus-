"""Configuração comum dos testes: banco SQLite em memória, isolado do banco real.

Antes de cada teste o banco é recriado pelas MIGRAÇÕES (não por create_all), então
os testes também garantem que as migrações funcionam.
"""

import os
import shutil
import tempfile
from pathlib import Path

PASTA_ARQUIVOS_TESTE = Path(tempfile.mkdtemp(prefix="nexus-nf-testes-"))
os.environ["AMBIENTE"] = "teste"
os.environ["DATABASE_URL"] = "sqlite:///:memory:"
os.environ["PREPARAR_BANCO_AO_INICIAR"] = "false"
os.environ["PASTA_ARQUIVOS"] = str(PASTA_ARQUIVOS_TESTE)
PASTA_EMAILS_TESTE = Path(tempfile.mkdtemp(prefix="nexus-nf-emails-"))
os.environ["PASTA_EMAILS"] = str(PASTA_EMAILS_TESTE)
os.environ.pop("SMTP_HOST", None)  # nos testes, e-mails viram arquivos .eml

from datetime import timedelta  # noqa: E402

import pytest  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402
from sqlalchemy import text  # noqa: E402

from app.core.seguranca import hash_token  # noqa: E402
from app.db.dados_demo import inserir_dados_demonstrativos  # noqa: E402
from app.db.migracoes import aplicar_migracoes  # noqa: E402
from app.db.sessao import Base, SessaoLocal, engine  # noqa: E402
from app.main import app  # noqa: E402
from app.modelos import SessaoUsuario  # noqa: E402
from app.modelos.comum import agora  # noqa: E402


@pytest.fixture(autouse=True)
def banco_limpo():
    for pasta in (PASTA_ARQUIVOS_TESTE, PASTA_EMAILS_TESTE):
        shutil.rmtree(pasta, ignore_errors=True)
        pasta.mkdir()
    with engine.begin() as conexao:
        Base.metadata.drop_all(conexao)
        conexao.execute(text("DROP TABLE IF EXISTS alembic_version"))
    aplicar_migracoes(engine)
    with SessaoLocal() as sessao:
        inserir_dados_demonstrativos(sessao)
    yield


@pytest.fixture
def pasta_arquivos() -> Path:
    return PASTA_ARQUIVOS_TESTE


@pytest.fixture
def pasta_emails() -> Path:
    return PASTA_EMAILS_TESTE


@pytest.fixture
def sessao():
    with SessaoLocal() as s:
        yield s


# Sessões abertas direto no banco (sem passar pelo login, que é lento de propósito).
TOKEN_ADMIN = "token-de-teste-administrador"
TOKEN_ADMINISTRATIVO = "token-de-teste-administrativo"
NOME_ADMIN = "Administrador NEXUS"


def _abrir_sessao(token: str, usuario_id: str) -> None:
    with SessaoLocal() as s:
        s.add(
            SessaoUsuario(token_hash=hash_token(token), usuario_id=usuario_id, expira_em=agora() + timedelta(hours=1))
        )
        s.commit()


def _cliente(token: str | None):
    with TestClient(app) as c:
        if token:
            c.headers["Authorization"] = f"Bearer {token}"
        yield c


@pytest.fixture
def cliente():
    """Logado como administrador (pode tudo)."""
    _abrir_sessao(TOKEN_ADMIN, "usr-admin")
    yield from _cliente(TOKEN_ADMIN)


@pytest.fixture
def cliente_administrativo():
    """Logado como Mariana Costa, perfil administrativo."""
    _abrir_sessao(TOKEN_ADMINISTRATIVO, "usr-demo")
    yield from _cliente(TOKEN_ADMINISTRATIVO)


@pytest.fixture
def cliente_anonimo():
    yield from _cliente(None)
