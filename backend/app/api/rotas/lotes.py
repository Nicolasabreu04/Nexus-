"""Envio em lote e download do ZIP com os arquivos renomeados."""

from typing import Annotated

from fastapi import APIRouter, File, Form, UploadFile
from fastapi.responses import StreamingResponse

from app.api.arquivos import ler_upload
from app.api.dependencias import SessaoDb, UsuarioAtual
from app.core.config import obter_configuracoes
from app.core.erros import RespostaErro
from app.esquemas.documentos import LoteSaida
from app.esquemas.leitura import ItemLeitura
from app.servicos import leitura, lotes
from app.servicos.exportacao import Estrutura, gerar_zip, nome_do_zip, transmitir

router = APIRouter(prefix="/lotes", tags=["Lotes"])


@router.post(
    "",
    summary="Registra várias notas de uma vez",
    responses={422: {"model": RespostaErro, "description": "Lote inválido (sem arquivos, dados fora de ordem…)"}},
)
def registrar(
    arquivos: Annotated[list[UploadFile], File(description="PDFs e/ou XMLs das notas")],
    dados: Annotated[str, Form(description="Lista JSON com os dados conferidos de cada arquivo, na mesma ordem")],
    sessao: SessaoDb,
    usuario: UsuarioAtual,
) -> LoteSaida:
    """Cada nota é registrada de forma independente: a resposta traz, para cada arquivo,
    o documento criado ou o motivo da recusa. Depois, baixe tudo em `GET /api/lotes/{id}/zip`."""
    return lotes.registrar_lote(sessao, [ler_upload(a) for a in arquivos], dados, usuario.nome)


@router.post("/leitura", summary="Lê vários arquivos e sugere o preenchimento de cada um (não grava nada)")
def ler(
    arquivos: Annotated[list[UploadFile], File(description="PDFs e/ou XMLs das notas")],
    sessao: SessaoDb,
) -> list[ItemLeitura]:
    """Primeiro passo do lote: a tela mostra a lista para conferência; depois envia tudo em `POST /api/lotes`.
    Aponta também notas repetidas dentro do próprio lote."""
    limite = obter_configuracoes().maximo_arquivos_por_lote
    return leitura.ler_lote(sessao, [ler_upload(a) for a in arquivos], limite)


@router.get("/{lote_id}", summary="Consulta um lote e seus documentos")
def obter(lote_id: str, sessao: SessaoDb) -> LoteSaida:
    return lotes.obter_lote(sessao, lote_id)


@router.get("/{lote_id}/zip", summary="Baixa os arquivos renomeados do lote, em um ZIP")
def baixar_zip(lote_id: str, sessao: SessaoDb, estrutura: Estrutura = "pastas") -> StreamingResponse:
    """`estrutura=pastas` (padrão) organiza em DOCUMENTOS/{ÁREA}/{FILIAL}/; `estrutura=plana` põe tudo na raiz."""
    _, documentos = lotes.documentos_do_lote(sessao, lote_id)
    arquivo, _ = gerar_zip(documentos, estrutura)
    nome = nome_do_zip(f"lote-{len(documentos)}-notas")
    return StreamingResponse(
        transmitir(arquivo),
        headers={"Content-Type": "application/zip", "Content-Disposition": f'attachment; filename="{nome}"'},
    )
