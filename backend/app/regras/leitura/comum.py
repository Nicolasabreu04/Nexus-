"""Funções compartilhadas pela leitura do XML e do PDF (iguais a ``src/utils/leitura/comum.js``)."""

import re
import unicodedata
from datetime import date

from app.regras.cnpj import normalizar_cnpj, validar_cnpj


def normalizar_texto(texto: str | None) -> str:
    """Maiúsculas e sem acentos — facilita a busca por rótulos ("Emissão" → "EMISSAO")."""
    decomposto = unicodedata.normalize("NFD", texto or "")
    return "".join(c for c in decomposto if not unicodedata.combining(c)).upper()


def data_iso(valor: str | None) -> date | None:
    """'2026-11-20T10:00:00-03:00' → date(2026, 11, 20); None se não for uma data válida."""
    try:
        return date.fromisoformat((valor or "")[:10])
    except ValueError:
        return None


def data_br(valor: str | None) -> date | None:
    """'20/11/2026' → date(2026, 11, 20); None se não existir (ex.: 31/02)."""
    encontrado = re.fullmatch(r"(\d{2})/(\d{2})/(\d{4})", valor or "")
    if not encontrado:
        return None
    dia, mes, ano = (int(p) for p in encontrado.groups())
    try:
        data = date(ano, mes, dia)
    except ValueError:
        return None
    return data if 2000 <= ano <= 2099 else None


def sem_zeros_a_esquerda(numero: str) -> str:
    """'000123' → '123'."""
    return re.sub(r"^0+(?=\d)", "", numero)


def somente_digitos(valor: str | None) -> str:
    return re.sub(r"\D", "", valor or "")


def cnpj_valido(valor: str | None) -> str | None:
    """CNPJ normalizado (14 caracteres) se for válido; senão None."""
    return normalizar_cnpj(valor) if valor and validar_cnpj(valor) else None


# Código do meio de pagamento da NF-e (tag tPag) → forma de pagamento do sistema.
# 15 = Boleto Bancário, 16 = Depósito Bancário (tabela da SEFAZ).
PAGAMENTO_POR_TPAG = {15: "BB", 16: "DB"}

_ROTULO_NUMERO = r"\s*(?:N[º°O]?\.?\s*)?[:#-]?\s*"
_CONTRATO = re.compile(rf"\b(?:CONTRATO|CTT){_ROTULO_NUMERO}(\d{{3,12}})\b")
_ORDEM_COMPRA = re.compile(
    rf"\b(?:ORDEM\s+DE\s+COMPRA|PEDIDO(?:\s+DE\s+COMPRA)?|O\.\s?C\.|OC){_ROTULO_NUMERO}(\d{{3,12}})\b"
)


def extrair_referencia(texto: str | None) -> tuple[str, str] | None:
    """Ordem de compra ou contrato em texto livre. Se aparecerem os dois, vale o primeiro no texto.

    Retorna (tipo, número), ex.: ('OC', '4500123456').
    """
    normalizado = normalizar_texto(texto)
    candidatos = [
        (achado.start(), tipo, achado.group(1))
        for tipo, padrao in (("CTT", _CONTRATO), ("OC", _ORDEM_COMPRA))
        if (achado := padrao.search(normalizado))
    ]
    if not candidatos:
        return None
    _, tipo, numero = min(candidatos)
    return tipo, numero
