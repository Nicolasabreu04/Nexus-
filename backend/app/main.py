"""Ponto de entrada da API.

Executar em desenvolvimento (dentro da pasta backend, com o ambiente virtual):
    uvicorn app.main:app --reload
Documentação interativa: http://localhost:8000/docs
"""

from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import RedirectResponse

from app import __version__
from app.api.router import api_router
from app.core.config import obter_configuracoes
from app.core.erros import registrar_tratadores_de_erro
from app.db.dados_demo import criar_primeiro_administrador, inserir_dados_demonstrativos
from app.db.migracoes import aplicar_migracoes
from app.db.sessao import SessaoLocal, engine


@asynccontextmanager
async def ciclo_de_vida(_: FastAPI) -> AsyncIterator[None]:
    """Ao iniciar: atualiza a estrutura do banco e, se estiver vazio, insere os dados demonstrativos."""
    config = obter_configuracoes()
    if config.preparar_banco_ao_iniciar:
        aplicar_migracoes(engine)
        with SessaoLocal() as sessao:
            if config.dados_demonstrativos:
                inserir_dados_demonstrativos(sessao)
            else:
                criar_primeiro_administrador(sessao)
    yield


def criar_app() -> FastAPI:
    config = obter_configuracoes()
    app = FastAPI(
        lifespan=ciclo_de_vida,
        title=f"{config.nome_sistema} — API",
        version=__version__,
        description=(
            "Classificação e renomeação padronizada de notas fiscais. "
            "Todas as respostas de erro seguem o formato `{mensagem, campo}`.\n\n"
            "**Para testar:** clique em **Authorize**, preencha *username* (e-mail) e *password* (senha), "
            "clique em Authorize e feche. Depois, abra qualquer rota, clique em **Execute** e veja a resposta."
        ),
        # Ajustes da documentação interativa (/docs):
        swagger_ui_parameters={
            "persistAuthorization": True,  # o login continua valendo ao recarregar a página
            "tryItOutEnabled": True,  # campos já liberados para testar, sem clicar em "Try it out"
            "filter": True,  # caixa de busca para filtrar as rotas
            "displayRequestDuration": True,  # mostra quanto tempo a API levou para responder
            "defaultModelsExpandDepth": -1,  # esconde a lista técnica de "Schemas" no fim da página
        },
    )

    app.add_middleware(
        CORSMiddleware,
        allow_origins=config.cors_origens,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
        expose_headers=["Content-Disposition"],
    )
    registrar_tratadores_de_erro(app)
    app.include_router(api_router)

    @app.get("/", include_in_schema=False)
    def raiz() -> RedirectResponse:
        return RedirectResponse("/docs")

    return app


app = criar_app()
