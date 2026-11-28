"""Download dos arquivos renomeados em um único ZIP.

Duas estruturas possíveis:
- ``pastas`` (padrão): DOCUMENTOS/{ÁREA}/{FILIAL}/{nome final}, pronta para copiar
  para a pasta da empresa ou para o servidor de arquivos;
- ``plana``: todos os arquivos renomeados na raiz do ZIP.

O ZIP sempre leva um ``indice.csv`` (abre direto no Excel) relacionando o nome
original, o nome novo e os dados de cada nota, para conferência e auditoria.
"""

import csv
import io
import zipfile
from collections.abc import Iterator
from datetime import datetime
from tempfile import SpooledTemporaryFile
from typing import Literal

from app.core.armazenamento import Armazenamento, obter_armazenamento
from app.core.config import obter_configuracoes
from app.modelos import Documento
from app.regras.documentos import STATUS

Estrutura = Literal["pastas", "plana"]

_COLUNAS = (
    "Nome final",
    "Pasta",
    "Nome original",
    "NF",
    "Fornecedor",
    "Filial",
    "Departamento",
    "Referência",
    "Pagamento",
    "Vencimento",
    "Status",
    "Situação no ZIP",
)


def _caminho_no_zip(documento: Documento, estrutura: Estrutura, usados: set[str]) -> str:
    pasta = documento.pasta_destino.strip("/") + "/" if estrutura == "pastas" and documento.pasta_destino else ""
    nome = documento.nome_final or documento.arquivo_nome_original
    candidato, n = f"{pasta}{nome}", 2
    tronco, ponto, extensao = nome.rpartition(".")
    # Dois arquivos com o mesmo nome não deveriam existir (número e fornecedor são obrigatórios), mas por garantia:
    while candidato in usados:
        candidato, n = f"{pasta}{tronco} ({n}){ponto}{extensao}", n + 1
    usados.add(candidato)
    return candidato


def celula_segura(valor: object) -> str:
    """Impede que um texto vire fórmula ao abrir o CSV no Excel ("injeção de fórmula").

    Ex.: um arquivo enviado com o nome '=HYPERLINK(...)' seria executado como fórmula.
    O apóstrofo no início faz o Excel tratar o conteúdo como texto.
    """
    texto = "" if valor is None else str(valor)
    return f"'{texto}" if texto[:1] in ("=", "+", "-", "@", "\t", "\r") else texto


def gerar_zip(
    documentos: list[Documento], estrutura: Estrutura = "pastas", armazenamento: Armazenamento | None = None
) -> tuple[SpooledTemporaryFile, int]:
    """Monta o ZIP (em memória até 50 MB; acima disso, em arquivo temporário).

    Retorna o arquivo posicionado no início e quantos arquivos entraram.
    """
    armazenamento = armazenamento or obter_armazenamento()
    temporario = SpooledTemporaryFile(max_size=50 * 1024 * 1024)  # noqa: SIM115 - fechado após o envio
    indice = io.StringIO()
    planilha = csv.writer(indice, delimiter=";")
    planilha.writerow(_COLUNAS)
    incluidos, usados = 0, set()

    with zipfile.ZipFile(temporario, "w", compression=zipfile.ZIP_DEFLATED) as zip_:
        for documento in documentos:
            disponivel = armazenamento.existe(documento.arquivo_caminho)
            caminho = _caminho_no_zip(documento, estrutura, usados) if disponivel else ""
            if disponivel:
                zip_.write(armazenamento.caminho_absoluto(documento.arquivo_caminho), caminho)
                incluidos += 1
            referencia = f"{documento.tipo_referencia or ''}{documento.numero_referencia or ''}"
            linha = (
                documento.nome_final or "",
                documento.pasta_destino or "",
                documento.arquivo_nome_original,
                documento.numero_nf,
                documento.fornecedor,
                documento.filial or "",
                documento.departamento or "",
                referencia,
                documento.pagamento or "",
                documento.vencimento.strftime("%d/%m/%Y") if documento.vencimento else "",
                STATUS.get(documento.status, documento.status),
                "Incluído" if disponivel else "Sem arquivo (dado demonstrativo)",
            )
            planilha.writerow(celula_segura(valor) for valor in linha)
        # BOM no início: o Excel reconhece os acentos (UTF-8) ao abrir com duplo clique.
        zip_.writestr("indice.csv", "﻿" + indice.getvalue())

    temporario.seek(0)
    return temporario, incluidos


def nome_do_zip(prefixo: str) -> str:
    momento = datetime.now(obter_configuracoes().fuso).strftime("%Y-%m-%d_%Hh%M")
    return f"NEXUS-NF_{prefixo}_{momento}.zip"


def transmitir(arquivo: SpooledTemporaryFile, bloco: int = 1024 * 1024) -> Iterator[bytes]:
    """Envia o ZIP em pedaços e fecha o arquivo temporário no final."""
    try:
        while dados := arquivo.read(bloco):
            yield dados
    finally:
        arquivo.close()
