"""Cadastro de usuários (somente administrador).

- e-mail único; usuários não são excluídos, apenas desativados;
- o sistema nunca fica sem um administrador ativo;
- senha definida pelo administrador (cadastro ou redefinição) obriga a troca no próximo acesso.
"""

from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.erros import ConflitoDeDados, ErroDeNegocio, NaoEncontrado
from app.core.seguranca import gerar_hash_senha, validar_forca_senha
from app.esquemas.usuarios import UsuarioEdicao, UsuarioEntrada, UsuarioSaida
from app.modelos import Usuario
from app.servicos.autenticacao import encerrar_sessoes


def _buscar(sessao: Session, usuario_id: str) -> Usuario:
    usuario = sessao.get(Usuario, usuario_id)
    if usuario is None:
        raise NaoEncontrado("Usuário não encontrado.")
    return usuario


def _email_livre(sessao: Session, email: str, id_atual: str | None = None) -> None:
    consulta = select(Usuario).where(Usuario.email == email)
    if id_atual:
        consulta = consulta.where(Usuario.id != id_atual)
    if sessao.scalar(consulta):
        raise ConflitoDeDados("Já existe um usuário com este e-mail.", campo="email")


def _administradores_ativos(sessao: Session) -> int:
    filtro = (Usuario.perfil == "administrador", Usuario.ativo.is_(True))
    return sessao.scalar(select(func.count()).where(*filtro)) or 0


def _garantir_um_administrador(sessao: Session, usuario: Usuario, deixara_de_ser_admin: bool) -> None:
    if deixara_de_ser_admin and usuario.administrador and usuario.ativo and _administradores_ativos(sessao) <= 1:
        raise ErroDeNegocio("O sistema precisa de ao menos um administrador ativo.", campo="perfil")


def _salvar(sessao: Session, usuario: Usuario) -> UsuarioSaida:
    try:
        sessao.commit()
    except IntegrityError as erro:
        sessao.rollback()
        raise ConflitoDeDados("Já existe um usuário com este e-mail.", campo="email") from erro
    sessao.refresh(usuario)
    return UsuarioSaida.model_validate(usuario)


def listar_usuarios(sessao: Session) -> list[UsuarioSaida]:
    usuarios = sessao.scalars(select(Usuario).order_by(Usuario.ativo.desc(), Usuario.nome))
    return [UsuarioSaida.model_validate(u) for u in usuarios]


def criar_usuario(sessao: Session, dados: UsuarioEntrada) -> UsuarioSaida:
    _email_livre(sessao, dados.email)
    validar_forca_senha(dados.senha_inicial, campo="senhaInicial")
    usuario = Usuario(
        nome=dados.nome,
        email=dados.email,
        cargo=dados.cargo,
        perfil=dados.perfil,
        senha_hash=gerar_hash_senha(dados.senha_inicial),
        ativo=True,
        deve_trocar_senha=True,
        tentativas_falhas=0,
    )
    sessao.add(usuario)
    return _salvar(sessao, usuario)


def atualizar_usuario(sessao: Session, usuario_id: str, dados: UsuarioEdicao) -> UsuarioSaida:
    usuario = _buscar(sessao, usuario_id)
    _email_livre(sessao, dados.email, usuario_id)
    _garantir_um_administrador(sessao, usuario, deixara_de_ser_admin=dados.perfil != "administrador")
    usuario.nome, usuario.email, usuario.cargo, usuario.perfil = dados.nome, dados.email, dados.cargo, dados.perfil
    if dados.nova_senha:
        validar_forca_senha(dados.nova_senha, campo="novaSenha")
        usuario.senha_hash = gerar_hash_senha(dados.nova_senha)
        usuario.deve_trocar_senha = True
        usuario.tentativas_falhas, usuario.bloqueado_ate = 0, None  # redefinir também desbloqueia
        encerrar_sessoes(sessao, usuario.id)
    return _salvar(sessao, usuario)


def alterar_status_usuario(sessao: Session, usuario_id: str, ativo: bool, quem_altera: Usuario) -> UsuarioSaida:
    usuario = _buscar(sessao, usuario_id)
    if not ativo and usuario.id == quem_altera.id:
        raise ErroDeNegocio("Você não pode desativar o próprio usuário.")
    if not ativo:
        _garantir_um_administrador(sessao, usuario, deixara_de_ser_admin=True)
        encerrar_sessoes(sessao, usuario.id)  # perde o acesso na hora
    usuario.ativo = ativo
    return _salvar(sessao, usuario)
