"""Dependências reutilizadas pelas rotas."""

from typing import Annotated

from fastapi import Depends, Header
from sqlalchemy.orm import Session

from app.db.sessao import obter_sessao

SessaoDb = Annotated[Session, Depends(obter_sessao)]


def obter_usuario_atual(
    x_usuario: Annotated[str | None, Header(description="Nome de quem está operando (provisório até o login)")] = None,
) -> str:
    """Quem está fazendo a operação, para registrar em "atualizado por" e no histórico.

    PROVISÓRIO: até a etapa B6 (login), o nome vem do cabeçalho ``X-Usuario``, enviado
    pelo frontend, e não há verificação. Na B6 esta função passa a ler o usuário do
    token de acesso, e as rotas que a usam não precisam mudar.
    """
    return (x_usuario or "").strip() or "Sistema"


UsuarioAtual = Annotated[str, Depends(obter_usuario_atual)]
