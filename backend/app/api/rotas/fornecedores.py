"""Rotas de fornecedores (substituem ``src/services/fornecedoresService.js``)."""

from fastapi import APIRouter, status

from app.api.dependencias import SessaoDb
from app.api.respostas import ERROS_CADASTRO, ERROS_LEITURA
from app.esquemas.cadastros import FornecedorEntrada, FornecedorSaida, StatusFornecedor
from app.servicos import fornecedores

router = APIRouter(prefix="/fornecedores", tags=["Fornecedores"])


@router.get("", summary="Lista os fornecedores com a quantidade de documentos de cada um")
def listar(sessao: SessaoDb, ativos: bool = False) -> list[FornecedorSaida]:
    """Use `?ativos=true` para trazer só os fornecedores sugeridos na Nova Nota Fiscal."""
    return fornecedores.listar_fornecedores(sessao, somente_ativos=ativos)


@router.get("/{id_fornecedor}", summary="Consulta um fornecedor", responses=ERROS_LEITURA)
def obter(id_fornecedor: str, sessao: SessaoDb) -> FornecedorSaida:
    return fornecedores.obter_fornecedor(sessao, id_fornecedor)


@router.post("", status_code=status.HTTP_201_CREATED, summary="Cadastra um fornecedor", responses=ERROS_CADASTRO)
def criar(dados: FornecedorEntrada, sessao: SessaoDb) -> FornecedorSaida:
    return fornecedores.criar_fornecedor(sessao, dados)


@router.put("/{id_fornecedor}", summary="Edita um fornecedor", responses={**ERROS_LEITURA, **ERROS_CADASTRO})
def atualizar(id_fornecedor: str, dados: FornecedorEntrada, sessao: SessaoDb) -> FornecedorSaida:
    """O nome padronizado não pode mudar se já houver documentos registrados com ele."""
    return fornecedores.atualizar_fornecedor(sessao, id_fornecedor, dados)


@router.patch("/{id_fornecedor}/status", summary="Ativa ou desativa um fornecedor", responses=ERROS_LEITURA)
def alterar_status(id_fornecedor: str, dados: StatusFornecedor, sessao: SessaoDb) -> FornecedorSaida:
    return fornecedores.alterar_status_fornecedor(sessao, id_fornecedor, dados.ativo)
