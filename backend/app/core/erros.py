"""Erros de negócio e o formato único de resposta de erro da API.

Todas as respostas de erro seguem o mesmo formato, que o frontend já espera
(o mesmo do ``ErroDeNegocio`` da camada de serviços simulada):

    {"mensagem": "Já existe uma filial com a sigla SSA.", "campo": "sigla"}

``campo`` é opcional e indica qual campo do formulário deve mostrar o erro.
"""

from fastapi import FastAPI, Request, status
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from pydantic import BaseModel
from starlette.exceptions import HTTPException as StarletteHTTPException


class RespostaErro(BaseModel):
    """Formato de toda resposta de erro (aparece na documentação /docs)."""

    mensagem: str
    campo: str | None = None


class ErroDeNegocio(Exception):
    """Regra de negócio violada (dado repetido, transição de status inválida etc.)."""

    status_http = status.HTTP_422_UNPROCESSABLE_CONTENT

    def __init__(self, mensagem: str, campo: str | None = None):
        super().__init__(mensagem)
        self.mensagem = mensagem
        self.campo = campo


class ConflitoDeDados(ErroDeNegocio):
    """O registro conflita com outro já existente (sigla, CNPJ, nota duplicada)."""

    status_http = status.HTTP_409_CONFLICT


class NaoEncontrado(ErroDeNegocio):
    status_http = status.HTTP_404_NOT_FOUND


class NaoAutenticado(ErroDeNegocio):
    """Sem login, ou com sessão expirada/encerrada."""

    status_http = status.HTTP_401_UNAUTHORIZED


class SemPermissao(ErroDeNegocio):
    """Logado, mas o perfil não permite a ação (ex.: administrativo alterando o layout)."""

    status_http = status.HTTP_403_FORBIDDEN


class MuitasTentativas(ErroDeNegocio):
    status_http = status.HTTP_429_TOO_MANY_REQUESTS


# Mensagens padrão do Pydantic (em inglês) para os casos mais comuns.
_TRADUCOES = {
    "missing": "Campo obrigatório.",
    "string_type": "Informe um texto.",
    "bool_type": "Informe verdadeiro ou falso.",
    "bool_parsing": "Informe verdadeiro ou falso.",
    "json_invalid": "O corpo da requisição não é um JSON válido.",
    "model_attributes_type": "Envie os dados como um objeto JSON.",
    "dict_type": "Envie os dados como um objeto JSON.",
}


def mensagem_validacao(erro: dict) -> str:
    return _TRADUCOES.get(erro["type"], erro["msg"])


def _resposta(status_http: int, mensagem: str, campo: str | None = None, **extras: object) -> JSONResponse:
    corpo = {"mensagem": mensagem, "campo": campo, **extras}
    return JSONResponse(status_code=status_http, content=corpo)


def registrar_tratadores_de_erro(app: FastAPI) -> None:
    @app.exception_handler(ErroDeNegocio)
    async def tratar_erro_de_negocio(_: Request, erro: ErroDeNegocio) -> JSONResponse:
        resposta = _resposta(erro.status_http, erro.mensagem, erro.campo)
        if isinstance(erro, NaoAutenticado):
            resposta.headers["WWW-Authenticate"] = "Bearer"
        return resposta

    @app.exception_handler(RequestValidationError)
    async def tratar_validacao(_: Request, erro: RequestValidationError) -> JSONResponse:
        detalhes = [
            {"campo": ".".join(str(parte) for parte in e["loc"] if parte != "body"), "mensagem": mensagem_validacao(e)}
            for e in erro.errors()
        ]
        primeiro = detalhes[0] if detalhes else {"campo": None, "mensagem": "Dados inválidos."}
        return _resposta(
            status.HTTP_422_UNPROCESSABLE_CONTENT, primeiro["mensagem"], primeiro["campo"] or None, detalhes=detalhes
        )

    @app.exception_handler(StarletteHTTPException)
    async def tratar_http(_: Request, erro: StarletteHTTPException) -> JSONResponse:
        mensagens = {404: "Recurso não encontrado.", 405: "Método não permitido."}
        # Mensagens padrão do Starlette (em inglês) são trocadas pelas nossas, em português.
        personalizada = isinstance(erro.detail, str) and erro.detail not in ("Not Found", "Method Not Allowed")
        mensagem = erro.detail if personalizada else mensagens.get(erro.status_code, "Erro na requisição.")
        return _resposta(erro.status_code, mensagem)
