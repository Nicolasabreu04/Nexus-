"""Login, sessão e troca da própria senha."""

from fastapi import APIRouter, status

from app.api.dependencias import SessaoDb, Token, UsuarioAtual
from app.core.erros import RespostaErro
from app.esquemas.usuarios import LoginEntrada, SessaoSaida, TrocaSenhaEntrada, UsuarioSaida
from app.servicos import autenticacao

router = APIRouter(prefix="/auth", tags=["Login"])


@router.post(
    "/login",
    summary="Entra no sistema e recebe o token de acesso",
    responses={
        401: {"model": RespostaErro, "description": "E-mail ou senha incorretos"},
        429: {"model": RespostaErro, "description": "Bloqueado após muitas senhas erradas"},
    },
)
def entrar(dados: LoginEntrada, sessao: SessaoDb) -> SessaoSaida:
    """Envie o `token` recebido em todas as outras chamadas: `Authorization: Bearer <token>`.
    No /docs, use o botão **Authorize** e cole o token."""
    return autenticacao.entrar(sessao, dados.email, dados.senha)


@router.get("/eu", summary="Usuário logado (nome, perfil, se precisa trocar a senha)")
def eu(usuario: UsuarioAtual) -> UsuarioSaida:
    return UsuarioSaida.model_validate(usuario)


@router.post("/logout", status_code=status.HTTP_204_NO_CONTENT, summary="Sai do sistema (encerra esta sessão)")
def sair(_: UsuarioAtual, sessao: SessaoDb, token: Token) -> None:
    autenticacao.sair(sessao, token)


@router.put("/senha", status_code=status.HTTP_204_NO_CONTENT, summary="Troca a própria senha")
def trocar_senha(dados: TrocaSenhaEntrada, usuario: UsuarioAtual, sessao: SessaoDb, token: Token) -> None:
    """As outras sessões abertas (outros computadores) são encerradas."""
    autenticacao.trocar_senha(sessao, usuario, dados.senha_atual, dados.nova_senha, token)
