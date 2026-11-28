"""Dependências reutilizadas pelas rotas: banco, usuário logado e permissões."""

from typing import Annotated

from fastapi import Depends
from fastapi.security import OAuth2PasswordBearer
from sqlalchemy.orm import Session

from app.core.erros import SemPermissao
from app.db.sessao import obter_sessao
from app.modelos import Usuario
from app.servicos.autenticacao import usuario_da_sessao

SessaoDb = Annotated[Session, Depends(obter_sessao)]

# Token no cabeçalho "Authorization: Bearer <token>".
# OAuth2PasswordBearer faz o botão "Authorize" do /docs pedir e-mail e senha (rota /api/auth/token),
# sem precisar copiar o token à mão. auto_error=False: a mensagem de erro é nossa, em português.
_bearer = OAuth2PasswordBearer(
    tokenUrl="/api/auth/token",
    auto_error=False,
    description="No /docs: em *username* coloque o e-mail; em *password*, a senha.",
)


def obter_token(token: Annotated[str | None, Depends(_bearer)]) -> str | None:
    return token or None


Token = Annotated[str | None, Depends(obter_token)]


def obter_usuario_atual(sessao: SessaoDb, token: Token) -> Usuario:
    """Quem está fazendo a operação (registrado em "responsável" e no histórico)."""
    return usuario_da_sessao(sessao, token)


UsuarioAtual = Annotated[Usuario, Depends(obter_usuario_atual)]


def exigir_administrador(usuario: UsuarioAtual) -> Usuario:
    if not usuario.administrador:
        raise SemPermissao("Somente o administrador pode fazer esta alteração.")
    return usuario


Administrador = Annotated[Usuario, Depends(exigir_administrador)]
SOMENTE_ADMINISTRADOR = [Depends(exigir_administrador)]
