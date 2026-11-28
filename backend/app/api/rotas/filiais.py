"""Rotas de filiais (substituem ``src/services/filiaisService.js``)."""

from fastapi import APIRouter, status

from app.api.dependencias import SOMENTE_ADMINISTRADOR, SessaoDb
from app.api.respostas import ERROS_CADASTRO, ERROS_LEITURA
from app.esquemas.cadastros import FilialEntrada, FilialSaida, StatusFilial
from app.servicos import filiais
from app.servicos.uso import UsoDetalhado

router = APIRouter(prefix="/filiais", tags=["Filiais"])


@router.get("", summary="Lista as filiais com a quantidade de documentos de cada uma")
def listar(sessao: SessaoDb, ativas: bool = False) -> list[FilialSaida]:
    """Use `?ativas=true` para trazer só as filiais disponíveis na Nova Nota Fiscal."""
    return filiais.listar_filiais(sessao, somente_ativas=ativas)


@router.get("/{id_filial}", summary="Consulta uma filial", responses=ERROS_LEITURA)
def obter(id_filial: str, sessao: SessaoDb) -> FilialSaida:
    return filiais.obter_filial(sessao, id_filial)


@router.get(
    "/{id_filial}/uso", summary="Documentos da filial por departamento e os mais recentes", responses=ERROS_LEITURA
)
def uso(id_filial: str, sessao: SessaoDb) -> UsoDetalhado:
    return filiais.detalhar_uso_filial(sessao, id_filial)


@router.post(
    dependencies=SOMENTE_ADMINISTRADOR,
    path="",
    status_code=status.HTTP_201_CREATED,
    summary="Cadastra uma filial",
    responses=ERROS_CADASTRO,
)
def criar(dados: FilialEntrada, sessao: SessaoDb) -> FilialSaida:
    return filiais.criar_filial(sessao, dados)


@router.put(
    dependencies=SOMENTE_ADMINISTRADOR,
    path="/{id_filial}",
    summary="Edita uma filial",
    responses={**ERROS_LEITURA, **ERROS_CADASTRO},
)
def atualizar(id_filial: str, dados: FilialEntrada, sessao: SessaoDb) -> FilialSaida:
    """A sigla não pode mudar se já houver documentos registrados com ela."""
    return filiais.atualizar_filial(sessao, id_filial, dados)


@router.patch(
    dependencies=SOMENTE_ADMINISTRADOR,
    path="/{id_filial}/status",
    summary="Ativa ou desativa uma filial",
    responses=ERROS_LEITURA,
)
def alterar_status(id_filial: str, dados: StatusFilial, sessao: SessaoDb) -> FilialSaida:
    return filiais.alterar_status_filial(sessao, id_filial, dados.ativa)
