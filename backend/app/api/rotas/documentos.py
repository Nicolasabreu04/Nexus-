"""Rotas de documentos (substituem ``src/services/documentosService.js``)."""

from datetime import date
from typing import Annotated, Literal

from fastapi import APIRouter, File, Form, Query, UploadFile, status
from fastapi.responses import FileResponse, StreamingResponse
from sqlalchemy import select

from app.api.arquivos import ler_upload
from app.api.dependencias import SessaoDb, UsuarioAtual
from app.core.armazenamento import obter_armazenamento
from app.core.erros import ErroDeNegocio, NaoEncontrado, RespostaErro
from app.esquemas.comum import validar_json
from app.esquemas.documentos import (
    ClassificacaoEntrada,
    DocumentoSaida,
    EventoSaida,
    InconsistenciaEntrada,
    NotaEntrada,
    Pagina,
    Pendencias,
    SelecaoDocumentos,
)
from app.esquemas.leitura import LeituraSaida
from app.modelos import Documento
from app.servicos import documentos, historico, leitura
from app.servicos.exportacao import Estrutura, gerar_zip, nome_do_zip, transmitir

router = APIRouter(prefix="/documentos", tags=["Documentos"])

ERROS = {
    404: {"model": RespostaErro, "description": "Documento não encontrado"},
    409: {"model": RespostaErro, "description": "Nota ou arquivo já registrado"},
    422: {"model": RespostaErro, "description": "Dados inválidos ou ação não permitida no status atual"},
}
CABECALHO_ZIP = {"Content-Type": "application/zip"}


@router.get("", summary="Lista os documentos, com filtros e paginação")
def listar(
    sessao: SessaoDb,
    q: str = "",
    filial: str = "",
    departamento: str = "",
    fornecedor: str = "",
    tipo_referencia: Annotated[str, Query(alias="tipoReferencia")] = "",
    pagamento: str = "",
    status_: Annotated[str, Query(alias="status", description="Um ou mais, separados por vírgula")] = "",
    periodo: Literal["tudo", "7d", "30d", "mes", "90d", "personalizado"] = "tudo",
    de: date | None = None,
    ate: date | None = None,
    vencimento: Literal["", "proximo", "vencido", "futuro"] = "",
    ordem: Literal["recentes", "antigos", "vencimento", "numero"] = "recentes",
    pagina: Annotated[int, Query(ge=1)] = 1,
    por_pagina: Annotated[int, Query(alias="porPagina", ge=1, le=200)] = 20,
) -> Pagina[DocumentoSaida]:
    """Mesmos parâmetros da URL da tela Documentos (`?status=pendente,em_conferencia`, `?vencimento=proximo`…)."""
    return documentos.listar_documentos(
        sessao,
        q=q,
        filial=filial,
        departamento=departamento,
        fornecedor=fornecedor,
        tipo_referencia=tipo_referencia,
        pagamento=pagamento,
        status=status_,
        periodo=periodo,
        de=de,
        ate=ate,
        vencimento=vencimento,
        ordem=ordem,
        pagina=pagina,
        por_pagina=por_pagina,
    )


@router.get("/pendencias", summary="Quantos documentos exigem ação (contador do menu)")
def pendencias(sessao: SessaoDb) -> Pendencias:
    return documentos.contar_pendencias(sessao)


@router.post(
    "",
    status_code=status.HTTP_201_CREATED,
    summary="Registra uma nota conferida (com o arquivo)",
    responses=ERROS,
)
def registrar(
    arquivo: Annotated[UploadFile, File(description="PDF ou XML da nota")],
    dados: Annotated[str, Form(description="JSON com os dados conferidos (mesmos campos da Nova Nota Fiscal)")],
    sessao: SessaoDb,
    usuario: UsuarioAtual,
) -> DocumentoSaida:
    """O arquivo é renomeado pelo layout vigente e guardado em `DOCUMENTOS/{ÁREA}/{FILIAL}/`."""
    nota = validar_json(NotaEntrada, dados)
    documento = documentos.registrar_documento(sessao, nota, ler_upload(arquivo), usuario.nome)
    return documentos.documento_saida(documento)


@router.post(
    "/leitura",
    summary="Lê o PDF ou XML e sugere o preenchimento (não grava nada)",
    responses={422: {"model": RespostaErro, "description": "Arquivo inválido"}},
)
def ler(arquivo: Annotated[UploadFile, File(description="PDF ou XML da nota")], sessao: SessaoDb) -> LeituraSaida:
    """Devolve os campos lidos do documento, os completados pelo histórico (`origens`),
    o nome que o arquivo terá e um aviso se a nota já estiver registrada.
    O usuário confere e depois registra com `POST /api/documentos`."""
    return leitura.ler_documento(sessao, ler_upload(arquivo))


@router.post("/zip", summary="Baixa os arquivos renomeados dos documentos escolhidos, em um ZIP")
def baixar_zip(
    selecao: SelecaoDocumentos,
    sessao: SessaoDb,
    estrutura: Estrutura = "pastas",
) -> StreamingResponse:
    if not selecao.ids:
        raise ErroDeNegocio("Selecione ao menos um documento.", campo="ids")
    if len(selecao.ids) > 500:
        raise ErroDeNegocio("Selecione no máximo 500 documentos por vez.", campo="ids")
    encontrados = sessao.scalars(select(Documento).where(Documento.id.in_(selecao.ids))).all()
    por_id = {d.id: d for d in encontrados}
    if faltando := [i for i in selecao.ids if i not in por_id]:
        raise NaoEncontrado(f"Documento não encontrado: {', '.join(faltando[:5])}.")
    arquivo, _ = gerar_zip([por_id[i] for i in dict.fromkeys(selecao.ids)], estrutura)
    nome = nome_do_zip(f"{len(por_id)}-documentos")
    return StreamingResponse(
        transmitir(arquivo), headers={**CABECALHO_ZIP, "Content-Disposition": f'attachment; filename="{nome}"'}
    )


@router.get("/{documento_id}", summary="Consulta um documento", responses=ERROS)
def obter(documento_id: str, sessao: SessaoDb) -> DocumentoSaida:
    return documentos.obter_documento(sessao, documento_id)


@router.get("/{documento_id}/arquivo", summary="Baixa o arquivo renomeado", responses=ERROS)
def baixar_arquivo(documento_id: str, sessao: SessaoDb) -> FileResponse:
    documento = documentos.buscar_documento(sessao, documento_id)
    armazenamento = obter_armazenamento()
    if not armazenamento.existe(documento.arquivo_caminho):
        raise NaoEncontrado("Este documento não tem arquivo guardado (dado demonstrativo).")
    return FileResponse(
        armazenamento.caminho_absoluto(documento.arquivo_caminho),
        filename=documento.nome_final or documento.arquivo_nome_original,
        media_type="application/pdf" if documento.arquivo_extensao == "pdf" else "application/xml",
    )


@router.get("/{documento_id}/historico", summary="Linha do tempo do documento", responses=ERROS)
def historico_do_documento(documento_id: str, sessao: SessaoDb) -> list[EventoSaida]:
    documentos.buscar_documento(sessao, documento_id)  # 404 se não existir
    return historico.listar_eventos_do_documento(sessao, documento_id)


@router.post("/{documento_id}/enviar-conferencia", summary="Pendente → em conferência", responses=ERROS)
def enviar_conferencia(documento_id: str, sessao: SessaoDb, usuario: UsuarioAtual) -> DocumentoSaida:
    return documentos.enviar_para_conferencia(sessao, documento_id, usuario.nome)


@router.post("/{documento_id}/inconsistencia", summary="Registra uma inconsistência", responses=ERROS)
def inconsistencia(
    documento_id: str, dados: InconsistenciaEntrada, sessao: SessaoDb, usuario: UsuarioAtual
) -> DocumentoSaida:
    return documentos.registrar_inconsistencia(sessao, documento_id, dados.observacao, usuario.nome)


@router.post("/{documento_id}/classificar", summary="Conclui a conferência e renomeia", responses=ERROS)
def classificar(
    documento_id: str, dados: ClassificacaoEntrada, sessao: SessaoDb, usuario: UsuarioAtual
) -> DocumentoSaida:
    """Gera o nome com o layout vigente e move o arquivo para `DOCUMENTOS/{ÁREA}/{FILIAL}/`."""
    return documentos.concluir_classificacao(sessao, documento_id, dados, usuario.nome)
