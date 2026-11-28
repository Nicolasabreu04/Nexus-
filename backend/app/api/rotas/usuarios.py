"""Cadastro de usuários — somente administrador."""

from fastapi import APIRouter, status

from app.api.dependencias import SOMENTE_ADMINISTRADOR, Administrador, SessaoDb
from app.api.respostas import ERROS_CADASTRO, ERROS_LEITURA
from app.esquemas.usuarios import StatusUsuario, UsuarioEdicao, UsuarioEntrada, UsuarioSaida
from app.servicos import usuarios

router = APIRouter(prefix="/usuarios", tags=["Usuários"], dependencies=SOMENTE_ADMINISTRADOR)


@router.get("", summary="Lista os usuários")
def listar(sessao: SessaoDb) -> list[UsuarioSaida]:
    return usuarios.listar_usuarios(sessao)


@router.post("", status_code=status.HTTP_201_CREATED, summary="Cadastra um usuário", responses=ERROS_CADASTRO)
def criar(dados: UsuarioEntrada, sessao: SessaoDb) -> UsuarioSaida:
    """A pessoa entra com a senha inicial e é obrigada a trocá-la no primeiro acesso."""
    return usuarios.criar_usuario(sessao, dados)


@router.put("/{usuario_id}", summary="Edita um usuário (e, se quiser, redefine a senha)", responses=ERROS_CADASTRO)
def atualizar(usuario_id: str, dados: UsuarioEdicao, sessao: SessaoDb) -> UsuarioSaida:
    return usuarios.atualizar_usuario(sessao, usuario_id, dados)


@router.patch("/{usuario_id}/status", summary="Ativa ou desativa um usuário", responses=ERROS_LEITURA)
def alterar_status(
    usuario_id: str, dados: StatusUsuario, sessao: SessaoDb, administrador: Administrador
) -> UsuarioSaida:
    """Desativar encerra as sessões da pessoa na hora. O sistema nunca fica sem administrador ativo."""
    return usuarios.alterar_status_usuario(sessao, usuario_id, dados.ativo, administrador)
