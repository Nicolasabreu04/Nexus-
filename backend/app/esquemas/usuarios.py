"""Login, sessão e cadastro de usuários."""

import re
from datetime import datetime
from typing import Annotated, Literal

from pydantic import AfterValidator

from app.esquemas.comum import ModeloApi, erro_validacao, texto

Perfil = Literal["administrador", "administrativo"]


def _email(valor: str) -> str:
    valor = valor.strip().lower()
    if not valor:
        raise erro_validacao("Informe o e-mail.")
    if len(valor) > 160 or not re.fullmatch(r"[^@\s]+@[^@\s]+\.[^@\s]+", valor):
        raise erro_validacao("E-mail inválido.")
    return valor


Email = Annotated[str, AfterValidator(_email)]


def _cargo(valor: str | None) -> str | None:
    valor = (valor or "").strip()
    if len(valor) > 80:
        raise erro_validacao("Use no máximo 80 caracteres.")
    return valor or None


Cargo = Annotated[str | None, AfterValidator(_cargo)]


class LoginEntrada(ModeloApi):
    email: Email
    senha: str


class UsuarioSaida(ModeloApi):
    id: str
    nome: str
    email: str
    cargo: str | None
    perfil: Perfil
    ativo: bool
    deve_trocar_senha: bool
    ultimo_acesso_em: datetime | None
    criado_em: datetime


class SessaoSaida(ModeloApi):
    token: str  # enviar em "Authorization: Bearer <token>"
    tipo: Literal["Bearer"] = "Bearer"
    expira_em: datetime
    usuario: UsuarioSaida


class SituacaoSistema(ModeloApi):
    precisa_configurar: bool  # nenhum usuário ainda: a tela oferece criar a conta do administrador


class PrimeiroAcessoEntrada(ModeloApi):
    nome: texto("o seu nome", 2, 120)
    email: Email
    cargo: Cargo = None
    senha: str


class EsqueciSenhaEntrada(ModeloApi):
    email: Email


class RedefinicaoEntrada(ModeloApi):
    token: str
    nova_senha: str


class LinkRedefinicao(ModeloApi):
    email: str


class Aviso(ModeloApi):
    mensagem: str


class TrocaSenhaEntrada(ModeloApi):
    senha_atual: str
    nova_senha: str


class UsuarioEntrada(ModeloApi):
    nome: texto("o nome", 2, 120)
    email: Email
    cargo: Cargo = None
    perfil: Perfil
    senha_inicial: str  # a pessoa troca no primeiro acesso


class UsuarioEdicao(ModeloApi):
    nome: texto("o nome", 2, 120)
    email: Email
    cargo: Cargo = None
    perfil: Perfil
    nova_senha: str | None = None  # redefinição pelo administrador (troca obrigatória no próximo acesso)


class StatusUsuario(ModeloApi):
    ativo: bool
