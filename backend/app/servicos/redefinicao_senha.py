"""Esqueci a senha: link de redefinição enviado por e-mail.

Cuidados de segurança:
- a resposta ao pedido é sempre a mesma, exista ou não o e-mail (não revela quem tem conta);
- o link vale por pouco tempo (30 min) e uma única vez; o banco guarda só o hash do token;
- no máximo 3 pedidos por hora para o mesmo usuário (evita encher a caixa de e-mail);
- ao redefinir, os outros links e as sessões abertas do usuário deixam de valer,
  e um eventual bloqueio por senhas erradas é desfeito.
"""

import logging
from datetime import timedelta

from sqlalchemy import delete, func, select
from sqlalchemy.orm import Session

from app.core.config import obter_configuracoes
from app.core.email import enviar_email
from app.core.erros import ErroDeNegocio
from app.core.seguranca import gerar_hash_senha, gerar_token, hash_token, validar_forca_senha
from app.modelos import RedefinicaoSenha, Usuario
from app.modelos.comum import agora
from app.servicos.autenticacao import encerrar_sessoes

registro = logging.getLogger("nexus_nf")

PEDIDOS_POR_HORA = 3
LINK_INVALIDO = "Este link de redefinição é inválido, já foi usado ou expirou. Peça um novo."


def _mensagem(usuario: Usuario, link: str, minutos: int) -> tuple[str, str]:
    primeiro_nome = usuario.nome.split()[0]
    texto = (
        f"Olá, {primeiro_nome}.\n\n"
        f"Recebemos um pedido para redefinir a sua senha no NEXUS NF.\n"
        f"Para criar uma senha nova, acesse o link abaixo (válido por {minutos} minutos e uma única vez):\n\n"
        f"{link}\n\n"
        f"Se não foi você, ignore este e-mail: a sua senha atual continua valendo.\n"
    )
    html = (
        f"<p>Olá, {primeiro_nome}.</p>"
        f"<p>Recebemos um pedido para redefinir a sua senha no <strong>NEXUS NF</strong>.</p>"
        f'<p><a href="{link}">Criar uma senha nova</a> (válido por {minutos} minutos e uma única vez).</p>'
        f"<p>Se não foi você, ignore este e-mail: a sua senha atual continua valendo.</p>"
    )
    return texto, html


def pedir_redefinicao(sessao: Session, email: str) -> None:
    """Envia o link, se o e-mail for de um usuário ativo. Não informa o resultado a quem pediu."""
    config = obter_configuracoes()
    momento = agora()
    usuario = sessao.scalar(select(Usuario).where(Usuario.email == email.strip().lower()))
    if usuario is None or not usuario.ativo:
        return

    pedidos_recentes = sessao.scalar(
        select(func.count()).where(
            RedefinicaoSenha.usuario_id == usuario.id, RedefinicaoSenha.criada_em > momento - timedelta(hours=1)
        )
    )
    if pedidos_recentes >= PEDIDOS_POR_HORA:
        registro.warning("Limite de pedidos de redefinição atingido para %s", usuario.email)
        return

    token = gerar_token()
    minutos = config.validade_link_senha_minutos
    sessao.add(
        RedefinicaoSenha(
            token_hash=hash_token(token), usuario_id=usuario.id, expira_em=momento + timedelta(minutes=minutos)
        )
    )
    sessao.commit()

    link = f"{config.url_sistema.rstrip('/')}/redefinir-senha?token={token}"
    texto, html = _mensagem(usuario, link, minutos)
    try:
        enviar_email(usuario.email, "NEXUS NF — redefinição de senha", texto, html)
    except OSError:  # servidor de e-mail fora do ar: registra, sem revelar nada a quem pediu
        registro.exception("Falha ao enviar o e-mail de redefinição para %s", usuario.email)


def _pedido_valido(sessao: Session, token: str) -> RedefinicaoSenha:
    pedido = sessao.get(RedefinicaoSenha, hash_token(token or ""))
    if pedido is None or pedido.usada_em is not None or pedido.expira_em <= agora():
        raise ErroDeNegocio(LINK_INVALIDO, campo="token")
    usuario = sessao.get(Usuario, pedido.usuario_id)
    if usuario is None or not usuario.ativo:
        raise ErroDeNegocio(LINK_INVALIDO, campo="token")
    return pedido


def verificar_link(sessao: Session, token: str) -> str:
    """Confere o link antes de mostrar o formulário. Devolve o e-mail (para a tela exibir)."""
    pedido = _pedido_valido(sessao, token)
    return sessao.get(Usuario, pedido.usuario_id).email


def redefinir_senha(sessao: Session, token: str, nova_senha: str) -> None:
    pedido = _pedido_valido(sessao, token)
    validar_forca_senha(nova_senha, campo="novaSenha")
    usuario = sessao.get(Usuario, pedido.usuario_id)
    usuario.senha_hash = gerar_hash_senha(nova_senha)
    usuario.deve_trocar_senha = False
    usuario.tentativas_falhas, usuario.bloqueado_ate = 0, None
    pedido.usada_em = agora()
    # Os outros links deste usuário e as sessões abertas deixam de valer.
    sessao.execute(
        delete(RedefinicaoSenha).where(
            RedefinicaoSenha.usuario_id == usuario.id, RedefinicaoSenha.token_hash != pedido.token_hash
        )
    )
    encerrar_sessoes(sessao, usuario.id)
    sessao.commit()
