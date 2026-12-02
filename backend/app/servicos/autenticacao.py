"""Login, sessão e troca de senha.

- Senha errada: mensagem genérica ("e-mail ou senha incorretos") — não revela se o e-mail existe.
- Após N senhas erradas seguidas, a conta fica bloqueada por alguns minutos.
- Cada login abre uma sessão com validade; sair do sistema encerra a sessão na hora.
- Usuário desativado perde o acesso imediatamente (as sessões dele são apagadas).
"""

from datetime import timedelta

from sqlalchemy import delete, func, select
from sqlalchemy.orm import Session

from app.core.config import obter_configuracoes
from app.core.erros import ConflitoDeDados, ErroDeNegocio, MuitasTentativas, NaoAutenticado
from app.core.seguranca import (
    HASH_FICTICIO,
    gerar_hash_senha,
    gerar_token,
    hash_token,
    validar_forca_senha,
    verificar_senha,
)
from app.esquemas.usuarios import SessaoSaida, UsuarioSaida
from app.modelos import SessaoUsuario, Usuario
from app.modelos.comum import agora

CREDENCIAIS_INVALIDAS = "E-mail ou senha incorretos."


def entrar(sessao: Session, email: str, senha: str) -> SessaoSaida:
    config = obter_configuracoes()
    momento = agora()
    usuario = sessao.scalar(select(Usuario).where(Usuario.email == email.strip().lower()))

    if usuario is None:
        verificar_senha(senha, HASH_FICTICIO)  # mesmo tempo de resposta de um e-mail existente
        raise NaoAutenticado(CREDENCIAIS_INVALIDAS)
    if usuario.bloqueado_ate and usuario.bloqueado_ate > momento:
        minutos = max(1, round((usuario.bloqueado_ate - momento).total_seconds() / 60))
        raise MuitasTentativas(f"Muitas tentativas com senha errada. Tente de novo em {minutos} minuto(s).")
    if not verificar_senha(senha, usuario.senha_hash):
        usuario.tentativas_falhas += 1
        if usuario.tentativas_falhas >= config.tentativas_login:
            usuario.tentativas_falhas = 0
            usuario.bloqueado_ate = momento + timedelta(minutes=config.bloqueio_login_minutos)
        sessao.commit()
        raise NaoAutenticado(CREDENCIAIS_INVALIDAS)
    if not usuario.ativo:
        raise NaoAutenticado("Este usuário está desativado. Procure o administrador do sistema.")

    usuario.tentativas_falhas = 0
    usuario.bloqueado_ate = None
    usuario.ultimo_acesso_em = momento
    token = gerar_token()
    expira_em = momento + timedelta(hours=config.duracao_sessao_horas)
    sessao.add(SessaoUsuario(token_hash=hash_token(token), usuario_id=usuario.id, expira_em=expira_em))
    sessao.execute(delete(SessaoUsuario).where(SessaoUsuario.expira_em < momento))  # limpeza das vencidas
    sessao.commit()
    return SessaoSaida(token=token, expira_em=expira_em, usuario=UsuarioSaida.model_validate(usuario))


def usuario_da_sessao(sessao: Session, token: str | None) -> Usuario:
    if not token:
        raise NaoAutenticado("Faça login para continuar.")
    registro = sessao.get(SessaoUsuario, hash_token(token))
    if registro is None or registro.expira_em <= agora():
        raise NaoAutenticado("Sua sessão expirou. Faça login novamente.")
    usuario = sessao.get(Usuario, registro.usuario_id)
    if usuario is None or not usuario.ativo:
        raise NaoAutenticado("Este usuário está desativado. Procure o administrador do sistema.")
    return usuario


def sair(sessao: Session, token: str) -> None:
    sessao.execute(delete(SessaoUsuario).where(SessaoUsuario.token_hash == hash_token(token)))
    sessao.commit()


def encerrar_sessoes(sessao: Session, usuario_id: str, exceto_token: str | None = None) -> None:
    """Desconecta o usuário de todos os computadores (opcionalmente, menos do atual)."""
    consulta = delete(SessaoUsuario).where(SessaoUsuario.usuario_id == usuario_id)
    if exceto_token:
        consulta = consulta.where(SessaoUsuario.token_hash != hash_token(exceto_token))
    sessao.execute(consulta)


def trocar_senha(sessao: Session, usuario: Usuario, senha_atual: str, nova_senha: str, token_atual: str) -> None:
    if not verificar_senha(senha_atual, usuario.senha_hash):
        raise ErroDeNegocio("A senha atual está incorreta.", campo="senhaAtual")
    validar_forca_senha(nova_senha, campo="novaSenha")
    if verificar_senha(nova_senha, usuario.senha_hash):
        raise ErroDeNegocio("A nova senha precisa ser diferente da atual.", campo="novaSenha")
    usuario.senha_hash = gerar_hash_senha(nova_senha)
    usuario.deve_trocar_senha = False
    encerrar_sessoes(sessao, usuario.id, exceto_token=token_atual)  # outros computadores precisam entrar de novo
    sessao.commit()


# ---------- Primeiro acesso ----------


def precisa_configurar(sessao: Session) -> bool:
    """Ainda não existe nenhum usuário: a tela de login oferece criar a conta do administrador."""
    return sessao.scalar(select(func.count()).select_from(Usuario)) == 0


def criar_primeira_conta(sessao: Session, nome: str, email: str, cargo: str | None, senha: str) -> SessaoSaida:
    """Cria o PRIMEIRO usuário (sempre administrador) e já entra no sistema.

    Só funciona com o banco vazio: depois disso, novas contas são criadas pelo
    administrador na tela Usuários. Assim ninguém consegue se cadastrar sozinho
    num sistema que já está em uso.
    """
    if not precisa_configurar(sessao):
        raise ConflitoDeDados("O sistema já tem um administrador. Entre com a sua conta ou peça acesso a ele.")
    validar_forca_senha(senha, campo="senha")
    sessao.add(
        Usuario(
            nome=nome,
            email=email.strip().lower(),
            cargo=cargo,
            perfil="administrador",
            senha_hash=gerar_hash_senha(senha),
            ativo=True,
            deve_trocar_senha=False,
            tentativas_falhas=0,
        )
    )
    sessao.commit()
    return entrar(sessao, email, senha)
