"""Envio de várias notas de uma vez (lote).

Cada nota do lote é registrada de forma independente: se uma tiver problema
(duplicada, dado inválido…), as outras seguem, e a resposta diz o que houve com
cada arquivo. No final, todos os arquivos renomeados podem ser baixados num ZIP.

A conferência humana continua obrigatória: o lote recebe os dados JÁ conferidos
pelo usuário na tela (a leitura automática preenche, o usuário confirma).
"""

import json

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.config import obter_configuracoes
from app.core.erros import ErroDeNegocio, NaoEncontrado, RespostaErro
from app.esquemas.comum import validar_json
from app.esquemas.documentos import ItemLote, LoteSaida, NotaEntrada
from app.modelos import Documento, Lote
from app.servicos.arquivos import ArquivoRecebido
from app.servicos.documentos import documento_saida, registrar_documento


def _ler_lista_de_dados(dados_json: str, quantidade: int) -> list:
    try:
        lista = json.loads(dados_json)
    except json.JSONDecodeError as erro:
        raise ErroDeNegocio("O campo 'dados' não é um JSON válido.", campo="dados") from erro
    if not isinstance(lista, list) or len(lista) != quantidade:
        raise ErroDeNegocio(
            f"Envie em 'dados' uma lista com os dados de cada arquivo, na mesma ordem ({quantidade} itens).",
            campo="dados",
        )
    return lista


def registrar_lote(sessao: Session, arquivos: list[ArquivoRecebido], dados_json: str, responsavel: str) -> LoteSaida:
    limite = obter_configuracoes().maximo_arquivos_por_lote
    if not arquivos:
        raise ErroDeNegocio("Envie ao menos um arquivo.", campo="arquivos")
    if len(arquivos) > limite:
        raise ErroDeNegocio(f"Envie no máximo {limite} arquivos por lote.", campo="arquivos")
    lista = _ler_lista_de_dados(dados_json, len(arquivos))

    lote = Lote(criado_por=responsavel, total_arquivos=len(arquivos), total_registrados=0)
    sessao.add(lote)
    sessao.commit()

    itens: list[ItemLote] = []
    for indice, (arquivo, dados) in enumerate(zip(arquivos, lista, strict=True)):
        try:
            nota = validar_json(NotaEntrada, dados if isinstance(dados, dict) else {})
            documento = registrar_documento(
                sessao,
                nota,
                arquivo,
                responsavel,
                lote_id=lote.id,
                detalhe_recebimento=f"Enviado em lote com {len(arquivos)} arquivo(s) ({arquivo.nome})",
            )
            itens.append(
                ItemLote(indice=indice, arquivo=arquivo.nome, sucesso=True, documento=documento_saida(documento))
            )
        except ErroDeNegocio as erro:
            sessao.rollback()
            erro_item = RespostaErro(mensagem=erro.mensagem, campo=erro.campo)
            itens.append(ItemLote(indice=indice, arquivo=arquivo.nome, sucesso=False, erro=erro_item))

    registrados = sum(item.sucesso for item in itens)
    criado_em = lote.criado_em
    if registrados:
        lote.total_registrados = registrados
        sessao.commit()
        lote_id = lote.id
    else:  # nada foi registrado: o lote não fica no banco
        sessao.delete(lote)
        sessao.commit()
        lote_id = None

    return LoteSaida(
        id=lote_id,
        criado_em=criado_em,
        criado_por=responsavel,
        total_arquivos=len(arquivos),
        total_registrados=registrados,
        itens=itens,
    )


def documentos_do_lote(sessao: Session, lote_id: str) -> tuple[Lote, list[Documento]]:
    lote = sessao.get(Lote, lote_id)
    if lote is None:
        raise NaoEncontrado("Lote não encontrado.")
    documentos = sessao.scalars(
        select(Documento).where(Documento.lote_id == lote_id).order_by(Documento.recebido_em, Documento.id)
    ).all()
    return lote, list(documentos)


def obter_lote(sessao: Session, lote_id: str) -> LoteSaida:
    lote, documentos = documentos_do_lote(sessao, lote_id)
    return LoteSaida(
        id=lote.id,
        criado_em=lote.criado_em,
        criado_por=lote.criado_por,
        total_arquivos=lote.total_arquivos,
        total_registrados=lote.total_registrados,
        itens=[
            ItemLote(indice=i, arquivo=d.arquivo_nome_original, sucesso=True, documento=documento_saida(d))
            for i, d in enumerate(documentos)
        ],
    )
