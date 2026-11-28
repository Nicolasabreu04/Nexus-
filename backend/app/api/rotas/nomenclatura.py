"""Rotas do layout da renomeação (substituem ``src/services/nomenclaturaService.js``)."""

from fastapi import APIRouter

from app.api.dependencias import SOMENTE_ADMINISTRADOR, SessaoDb, UsuarioAtual
from app.core.erros import RespostaErro
from app.esquemas.nomenclatura import LayoutEntrada, LayoutSaida, OpcoesLayout, PreviaEntrada, PreviaSaida
from app.servicos import nomenclatura

router = APIRouter(tags=["Layout da renomeação"])

ERRO_VALIDACAO = {422: {"model": RespostaErro, "description": "Layout inválido"}}


@router.get("/configuracoes/nomenclatura", summary="Layout vigente")
def obter(sessao: SessaoDb) -> LayoutSaida:
    return nomenclatura.obter_layout(sessao)


@router.put(
    "/configuracoes/nomenclatura",
    dependencies=SOMENTE_ADMINISTRADOR,
    summary="Salva um novo layout (cria uma nova versão)",
    responses={**ERRO_VALIDACAO, 409: {"model": RespostaErro, "description": "Outra pessoa salvou ao mesmo tempo"}},
)
def salvar(dados: LayoutEntrada, sessao: SessaoDb, usuario: UsuarioAtual) -> LayoutSaida:
    """Vale para as notas processadas a partir de agora. Os documentos já renomeados mantêm o nome.

    Somente o perfil **administrador**.
    """
    return nomenclatura.salvar_layout(sessao, dados, usuario.nome)


@router.get("/configuracoes/nomenclatura/versoes", summary="Histórico de versões do layout")
def versoes(sessao: SessaoDb) -> list[LayoutSaida]:
    return nomenclatura.listar_versoes(sessao)


@router.get("/configuracoes/nomenclatura/opcoes", summary="Partes, separadores e formatos de data disponíveis")
def opcoes() -> OpcoesLayout:
    return nomenclatura.opcoes_layout()


@router.post(
    "/nomenclatura/previa", summary="Monta o nome do arquivo a partir dos dados da nota", responses=ERRO_VALIDACAO
)
def previa(entrada: PreviaEntrada, sessao: SessaoDb) -> PreviaSaida:
    """Partes ainda vazias aparecem como molde (ex.: `FORNECEDOR`).

    Envie `layout` para testar um layout antes de salvá-lo. Sem `layout`, o vigente é usado.
    """
    return nomenclatura.gerar_previa(sessao, entrada.dados, entrada.layout)
