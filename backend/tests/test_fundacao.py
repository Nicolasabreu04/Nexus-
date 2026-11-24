from fastapi import APIRouter
from fastapi.testclient import TestClient
from pydantic import BaseModel

from app.core.config import Configuracoes
from app.core.erros import ConflitoDeDados
from app.db.sessao import SessaoLocal, obter_sessao
from app.main import app


def test_saude_informa_api_e_banco(cliente):
    resposta = cliente.get("/api/saude")
    assert resposta.status_code == 200
    corpo = resposta.json()
    assert corpo["status"] == "ok"
    assert corpo["banco"] == "ok"
    assert corpo["sistema"] == "NEXUS NF"
    assert corpo["ambiente"] == "teste"


def test_saude_avisa_quando_o_banco_cai(cliente):
    class SessaoQuebrada:
        def execute(self, *_):
            raise RuntimeError("banco fora do ar")

    app.dependency_overrides[obter_sessao] = lambda: SessaoQuebrada()
    try:
        resposta = cliente.get("/api/saude")
    finally:
        app.dependency_overrides.clear()
    assert resposta.status_code == 503
    assert resposta.json()["banco"] == "indisponivel"


def test_raiz_leva_para_a_documentacao(cliente):
    resposta = cliente.get("/", follow_redirects=False)
    assert resposta.status_code in (302, 307)
    assert resposta.headers["location"] == "/docs"
    assert cliente.get("/openapi.json").status_code == 200


def test_cors_libera_o_frontend(cliente):
    resposta = cliente.options(
        "/api/saude",
        headers={"Origin": "http://localhost:5173", "Access-Control-Request-Method": "GET"},
    )
    assert resposta.headers["access-control-allow-origin"] == "http://localhost:5173"
    bloqueado = cliente.options(
        "/api/saude",
        headers={"Origin": "http://site-estranho.com", "Access-Control-Request-Method": "GET"},
    )
    assert "access-control-allow-origin" not in bloqueado.headers


def test_erros_seguem_o_formato_mensagem_campo():
    router = APIRouter()

    class Entrada(BaseModel):
        sigla: str

    @router.post("/_teste/conflito")
    def conflito():
        raise ConflitoDeDados("Já existe uma filial com a sigla SSA.", campo="sigla")

    @router.post("/_teste/validacao")
    def validacao(entrada: Entrada):
        return entrada

    app.include_router(router)
    with TestClient(app) as c:
        r = c.post("/_teste/conflito")
        assert r.status_code == 409
        assert r.json() == {"mensagem": "Já existe uma filial com a sigla SSA.", "campo": "sigla"}

        r = c.post("/_teste/validacao", json={})
        assert r.status_code == 422
        assert r.json()["campo"] == "sigla"

        r = c.get("/api/rota-que-nao-existe")
        assert r.status_code == 404
        assert r.json()["mensagem"] == "Recurso não encontrado."


def test_configuracoes_leem_lista_de_origens_e_resolvem_caminhos(monkeypatch):
    monkeypatch.setenv("CORS_ORIGENS", "http://a.com, http://b.com")
    monkeypatch.setenv("DATABASE_URL", "sqlite:///./dados/x.db")
    config = Configuracoes()
    assert config.cors_origens == ["http://a.com", "http://b.com"]
    assert config.pasta_arquivos.is_absolute()
    assert config.url_banco.endswith("/backend/dados/x.db")


def test_sessao_real_abre_e_fecha():
    with SessaoLocal() as sessao:
        assert sessao.connection() is not None
