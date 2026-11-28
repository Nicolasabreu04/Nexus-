"""Leitura aproximada do texto de um PDF (DANFE ou nota em layout livre).

Mesmas regras de ``src/utils/leitura/danfeTexto.js``. Diferente do XML, aqui os
dados são localizados por rótulos e padrões — por isso todo campo preenchido
deve ser conferido pelo usuário.
"""

import io
import re
from collections.abc import Callable

from pypdf import PdfReader
from pypdf.errors import PdfReadError

from app.regras.chave_acesso import decompor_chave_acesso, encontrar_chave_acesso
from app.regras.cnpj import normalizar_cnpj, validar_cnpj
from app.regras.leitura import CamposLidos, ResultadoLeitura
from app.regras.leitura.comum import data_br, extrair_referencia, normalizar_texto, sem_zeros_a_esquerda

MAXIMO_DE_PAGINAS = 3
_DATA = r"(\d{2}/\d{2}/\d{4})"
_CNPJ_FORMATADO = re.compile(r"\b[0-9A-Z]{2}\.[0-9A-Z]{3}\.[0-9A-Z]{3}/[0-9A-Z]{4}-\d{2}\b")
_CNPJ_SEM_MASCARA = re.compile(r"\b\d{14}\b")

AVISO_SEM_TEXTO = (
    "O PDF não contém texto selecionável (provavelmente é uma imagem digitalizada) e o OCR não conseguiu lê-lo. "
    "Preencha os dados manualmente."
)
AVISO_OCR = (
    "PDF digitalizado: o texto foi reconhecido por OCR (leitura da imagem). "
    "Confira cada campo com atenção — números parecidos podem ter sido trocados."
)
_MINIMO_DE_TEXTO = 30


def extrair_texto_pdf(conteudo: bytes, maximo_de_paginas: int = MAXIMO_DE_PAGINAS) -> str | None:
    """Texto das primeiras páginas; None se o PDF não puder ser aberto (corrompido ou protegido)."""
    try:
        leitor = PdfReader(io.BytesIO(conteudo))
        if leitor.is_encrypted:
            return None
        return "\n".join((pagina.extract_text() or "") for pagina in leitor.pages[:maximo_de_paginas])
    except (PdfReadError, ValueError, KeyError, OSError):
        return None


def _data_apos_rotulo(texto: str, rotulos: list[str]):
    for rotulo in rotulos:
        encontrado = re.search(rf"{rotulo}\D{{0,40}}?{_DATA}", texto)
        if encontrado and (data := data_br(encontrado.group(1))):
            return data
    return None


def _cnpjs(texto: str) -> list[str]:
    """CNPJs válidos na ordem em que aparecem, sem repetição."""
    achados = sorted([*_CNPJ_FORMATADO.finditer(texto), *_CNPJ_SEM_MASCARA.finditer(texto)], key=lambda m: m.start())
    validos = [normalizar_cnpj(m.group(0)) for m in achados if validar_cnpj(m.group(0))]
    return list(dict.fromkeys(validos))


def _numero_nf(texto: str) -> str | None:
    # Formato do DANFE: "Nº 000.123.456"; depois, formas livres ("NF 123", "Nota fiscal nº 123").
    padroes = (
        r"\bN[º°O]\.?\s*:?\s*(\d{3}\.\d{3}\.\d{3})\b",
        r"\b(?:NOTA\s+FISCAL|NF-?E?|NFS-?E)\s*(?:N[º°O]\.?)?\s*:?\s*(\d{1,9})\b",
        r"\bN[º°O]\.?\s*:?\s*(\d{1,9})\b",
    )
    for padrao in padroes:
        if encontrado := re.search(padrao, texto):
            return sem_zeros_a_esquerda(encontrado.group(1).replace(".", ""))
    return None


def _fornecedor(texto: str) -> str | None:
    padroes = (
        # Canhoto do DANFE: "RECEBEMOS DE <RAZÃO SOCIAL> OS PRODUTOS…"
        r"RECEBEMOS\s+DE\s+(.{3,90}?)\s+OS\s+PRODUTOS",
        r"(?:RAZAO\s+SOCIAL|NOME\s*/\s*RAZAO\s+SOCIAL|EMITENTE|PRESTADOR(?:\s+DE\s+SERVICOS)?)\s*:?\s*"
        r"([^\n]{3,90}?)\s*(?:\n|CNPJ|$)",
    )
    for padrao in padroes:
        encontrado = re.search(padrao, texto)
        nome = encontrado.group(1).strip() if encontrado else None
        if nome and re.search(r"[A-Z]{2}", nome):
            return nome
    return None


def _pagamento(texto: str) -> str | None:
    boleto = bool(re.search(r"\bBOLETO\b", texto))
    deposito = bool(re.search(r"\bDEPOSITO\b|\bTRANSFERENCIA\s+BANCARIA\b", texto))
    if boleto == deposito:  # nenhum ou ambos: ambíguo
        return None
    return "BB" if boleto else "DB"


def ler_texto(texto_original: str | None) -> ResultadoLeitura:
    """Interpreta o texto já extraído do PDF (uma linha por linha do documento)."""
    texto = normalizar_texto(texto_original)
    if len(re.sub(r"\s", "", texto)) < _MINIMO_DE_TEXTO:
        return ResultadoLeitura(avisos=[AVISO_SEM_TEXTO])

    chave = encontrar_chave_acesso(texto)
    da_chave = decompor_chave_acesso(chave) if chave else None
    cnpjs = _cnpjs(texto)
    cnpj_emitente = da_chave["cnpj_emitente"] if da_chave else (cnpjs[0] if cnpjs else None)
    fornecedor = _fornecedor(texto)
    referencia = extrair_referencia(texto)

    campos = CamposLidos(
        cnpj_emitente=cnpj_emitente,
        numero_nf=da_chave["numero_nf"] if da_chave else _numero_nf(texto),
        fornecedor=fornecedor,
        data_emissao=_data_apos_rotulo(texto, [r"DATA\s+D[AE]\s+EMISSAO", "EMISSAO", r"EMITIDA\s+EM"]),
        cnpj_destinatario=next((c for c in cnpjs if c != cnpj_emitente), None),
        tipo_referencia=referencia[0] if referencia else None,
        numero_referencia=referencia[1] if referencia else None,
        pagamento=_pagamento(texto),
        vencimento=_data_apos_rotulo(texto, [r"DATA\s+D[OE]\s+VENCIMENTO", r"VENC(?:IMENTO|TO|\.)?"]),
    )
    avisos = ["Leitura de PDF é aproximada: confira todos os campos com o documento."]
    if not chave:
        avisos.append("Chave de acesso não encontrada no PDF — número e CNPJ foram localizados por aproximação.")
    return ResultadoLeitura(
        tipo_documento="DANFE" if chave else None,
        campos=campos,
        nomes_fornecedor=[fornecedor] if fornecedor else [],
        chave_acesso=chave,
        avisos=avisos,
    )


def ler_pdf(conteudo: bytes, ocr: Callable[[bytes], str | None] | None = None) -> ResultadoLeitura:
    """Lê o texto do PDF. Sem texto selecionável (PDF escaneado), recorre ao OCR, se informado."""
    texto = extrair_texto_pdf(conteudo)
    if texto is None:
        return ResultadoLeitura(avisos=["Não foi possível abrir o PDF (corrompido ou protegido por senha)."])
    if len(re.sub(r"\s", "", texto)) < _MINIMO_DE_TEXTO and ocr is not None:
        texto_ocr = ocr(conteudo)
        if texto_ocr and len(re.sub(r"\s", "", texto_ocr)) >= _MINIMO_DE_TEXTO:
            resultado = ler_texto(texto_ocr)
            resultado.avisos.insert(0, AVISO_OCR)
            resultado.lido_por_ocr = True
            return resultado
    return ler_texto(texto)
