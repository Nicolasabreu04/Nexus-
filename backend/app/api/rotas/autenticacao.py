"""Login, sessão e troca da própria senha."""

from typing import Annotated

from fastapi import APIRouter, Depends, status
from fastapi.security import OAuth2PasswordRequestForm

from app.api.dependencias import SessaoDb, Token, UsuarioAtual
from app.core.erros import RespostaErro
from app.esquemas.usuarios import (
    Aviso,
    EsqueciSenhaEntrada,
    LinkRedefinicao,
    LoginEntrada,
    PrimeiroAcessoEntrada,
    RedefinicaoEntrada,
    SessaoSaida,
    SituacaoSistema,
    TrocaSenhaEntrada,
    UsuarioSaida,
)
from app.servicos import autenticacao, redefinicao_senha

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


@router.post("/token", summary="Login no formato OAuth2 (usado pelo botão Authorize do /docs)")
def entrar_formulario(dados: Annotated[OAuth2PasswordRequestForm, Depends()], sessao: SessaoDb) -> dict:
    """Mesma regra de `POST /api/auth/login`, no formato padrão OAuth2 (formulário com
    `username` e `password`). O frontend usa `/api/auth/login`; esta rota existe para o /docs."""
    resposta = autenticacao.entrar(sessao, dados.username, dados.password)
    return {"access_token": resposta.token, "token_type": "bearer"}


@router.get("/situacao", summary="O sistema já tem usuários? (tela de primeiro acesso)")
def situacao(sessao: SessaoDb) -> SituacaoSistema:
    return SituacaoSistema(precisa_configurar=autenticacao.precisa_configurar(sessao))


@router.post(
    "/primeiro-acesso",
    status_code=status.HTTP_201_CREATED,
    summary="Cria a conta do administrador (só quando ainda não existe nenhum usuário)",
    responses={409: {"model": RespostaErro, "description": "O sistema já foi configurado"}},
)
def primeiro_acesso(dados: PrimeiroAcessoEntrada, sessao: SessaoDb) -> SessaoSaida:
    """A primeira conta é sempre de administrador e já sai logada. Depois disso, esta rota
    fica bloqueada: novas contas são criadas pelo administrador em `POST /api/usuarios`."""
    return autenticacao.criar_primeira_conta(sessao, dados.nome, dados.email, dados.cargo, dados.senha)


@router.post(
    "/esqueci-senha",
    status_code=status.HTTP_202_ACCEPTED,
    summary="Envia por e-mail um link para criar uma senha nova",
)
def esqueci_senha(dados: EsqueciSenhaEntrada, sessao: SessaoDb) -> Aviso:
    """A resposta é sempre a mesma, exista ou não o e-mail. O link vale 30 minutos e uma única vez.
    Sem servidor de e-mail configurado, a mensagem é gravada em `backend/emails/` (arquivo .eml)."""
    redefinicao_senha.pedir_redefinicao(sessao, dados.email)
    return Aviso(
        mensagem="Se o e-mail estiver cadastrado, você receberá em instantes um link para criar uma senha nova."
    )


@router.get(
    "/redefinir-senha",
    summary="Confere se o link de redefinição ainda vale",
    responses={422: {"model": RespostaErro, "description": "Link inválido, usado ou expirado"}},
)
def verificar_link(token: str, sessao: SessaoDb) -> LinkRedefinicao:
    return LinkRedefinicao(email=redefinicao_senha.verificar_link(sessao, token))


@router.post(
    "/redefinir-senha",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Cria a senha nova a partir do link recebido por e-mail",
    responses={422: {"model": RespostaErro, "description": "Link inválido ou senha fraca"}},
)
def redefinir_senha(dados: RedefinicaoEntrada, sessao: SessaoDb) -> None:
    redefinicao_senha.redefinir_senha(sessao, dados.token, dados.nova_senha)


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
