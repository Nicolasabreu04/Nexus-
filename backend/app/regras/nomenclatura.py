"""Regra de nomenclatura do NEXUS NF (mesmo comportamento de ``src/utils/nomenclatura.js``).

O layout (ordem das partes, separador, prefixo da NF e formato da data) é configurável.
Padrão oficial:

    {FILIAL}-NF{NUMERO}-{FORNECEDOR}-{AREA}-{TIPO}{NUMERO}-{PAGAMENTO}-{DD.MM.AAAA}.{ext}
    Ex.: SSA-NF123456-FRAPORT-OPE-OC987654-BB-30.11.2026.pdf

Funções puras: não usam banco nem HTTP, então são testadas isoladamente.
"""

import re
import unicodedata
from dataclasses import dataclass, field
from datetime import date

# ---------- Partes do nome e opções do layout ----------


@dataclass(frozen=True)
class Segmento:
    rotulo: str
    formato: str
    origem: str
    obrigatorio: bool = False


SEGMENTOS: dict[str, Segmento] = {
    "filial": Segmento("Filial", "{FILIAL}", "Sigla da filial — cadastrada em Filiais"),
    "numeroNf": Segmento("Número da NF", "{PREFIXO}{NÚMERO}", "Número da nota fiscal, apenas dígitos", True),
    "fornecedor": Segmento("Fornecedor", "{FORNECEDOR}", "Nome padronizado — cadastrado em Fornecedores", True),
    "departamento": Segmento("Departamento", "{ÁREA}", "Departamento responsável: ADM, OPE ou TI"),
    "referencia": Segmento("Referência", "{OC|CTT}{NÚMERO}", "Ordem de compra ou contrato"),
    "pagamento": Segmento("Pagamento", "{BB|DB}", "Boleto bancário ou depósito bancário"),
    "vencimento": Segmento("Vencimento", "{DATA}", "Data de vencimento"),
}

SEGMENTOS_OBRIGATORIOS = tuple(chave for chave, s in SEGMENTOS.items() if s.obrigatorio)

SEPARADORES = {"-": "Hífen ( - )", "_": "Sublinhado ( _ )", ".": "Ponto ( . )"}

# Rótulo exibido → formato do Python (strftime)
FORMATOS_VENCIMENTO = {
    "DD.MM.AAAA": "%d.%m.%Y",
    "DD-MM-AAAA": "%d-%m-%Y",
    "DD.MM.AA": "%d.%m.%y",
    "AAAA-MM-DD": "%Y-%m-%d",
    "AAAAMMDD": "%Y%m%d",
}


@dataclass(frozen=True)
class Layout:
    segmentos: tuple[str, ...] = tuple(SEGMENTOS)
    separador: str = "-"
    prefixo_nf: str = "NF"
    formato_vencimento: str = "DD.MM.AAAA"


LAYOUT_PADRAO = Layout()


@dataclass
class DadosNome:
    filial: str | None = None
    numero_nf: str | None = None
    fornecedor: str | None = None
    departamento: str | None = None
    tipo_referencia: str | None = None
    numero_referencia: str | None = None
    pagamento: str | None = None
    vencimento: date | None = None
    extensao: str | None = None


# Dados do enunciado do projeto, usados para ilustrar o layout.
EXEMPLO = DadosNome(
    filial="SSA",
    numero_nf="123456",
    fornecedor="FRAPORT",
    departamento="OPE",
    tipo_referencia="OC",
    numero_referencia="987654",
    pagamento="BB",
    vencimento=date(2026, 11, 30),
    extensao="pdf",
)


# ---------- Funções ----------


def formatar_data(data: date, formato: str = LAYOUT_PADRAO.formato_vencimento) -> str:
    """date(2026, 11, 30) → '30.11.2026' (ou no formato do layout, ex.: 'AAAAMMDD' → '20261130')."""
    return data.strftime(FORMATOS_VENCIMENTO.get(formato, "%d.%m.%Y"))


def normalizar_segmento(texto: str | None) -> str:
    """Maiúsculas, sem acentos, sem espaços e sem símbolos: 'Fraport Brasil S.A.' → 'FRAPORTBRASILSA'."""
    sem_acentos = "".join(c for c in unicodedata.normalize("NFD", texto or "") if not unicodedata.combining(c))
    return re.sub(r"[^A-Z0-9]", "", sem_acentos.upper())


def padronizar_fornecedor(nome_digitado: str, cadastrados: list[tuple[str, str]]) -> tuple[str, bool]:
    """Nome usado no arquivo para o fornecedor digitado.

    ``cadastrados`` é uma lista de (nome, nome_padronizado). Se o fornecedor for
    encontrado pelo nome ou pelo nome padronizado, usa o padronizado do cadastro;
    senão, normaliza o texto. Retorna (nome_padronizado, encontrado_no_cadastro).
    """
    normalizado = normalizar_segmento(nome_digitado)
    if not normalizado:
        return "", False
    for nome, padronizado in cadastrados:
        if normalizar_segmento(nome) == normalizado or padronizado == normalizado:
            return padronizado, True
    return normalizado, False


@dataclass
class ParteNome:
    chave: str
    rotulo: str
    valor: str | None
    modelo: str = field(default="")  # "molde" exibido enquanto a parte está vazia


def _parte(chave: str, d: DadosNome, layout: Layout) -> tuple[str | None, str]:
    match chave:
        case "filial":
            return d.filial or None, "FILIAL"
        case "numeroNf":
            return (f"{layout.prefixo_nf}{d.numero_nf}" if d.numero_nf else None), f"{layout.prefixo_nf}000000"
        case "fornecedor":
            return d.fornecedor or None, "FORNECEDOR"
        case "departamento":
            return d.departamento or None, "AREA"
        case "referencia":
            valor = f"{d.tipo_referencia}{d.numero_referencia}" if d.tipo_referencia and d.numero_referencia else None
            return valor, f"{d.tipo_referencia or 'OC'}000000"
        case "pagamento":
            return d.pagamento or None, "PG"
        case "vencimento":
            valor = formatar_data(d.vencimento, layout.formato_vencimento) if d.vencimento else None
            return valor, layout.formato_vencimento
    return None, chave


def montar_partes(dados: DadosNome, layout: Layout = LAYOUT_PADRAO) -> list[ParteNome]:
    """Partes do nome na ordem do layout; as vazias trazem o molde (prévia em tempo real)."""
    partes = []
    for chave in layout.segmentos:
        valor, molde = _parte(chave, dados, layout)
        partes.append(ParteNome(chave, SEGMENTOS[chave].rotulo if chave in SEGMENTOS else chave, valor, molde))
    return partes


def juntar_partes(partes: list[ParteNome], extensao: str | None, layout: Layout = LAYOUT_PADRAO) -> str:
    nome = layout.separador.join(p.valor if p.valor is not None else p.modelo for p in partes)
    return f"{nome}.{extensao}" if extensao else nome


def gerar_nome(dados: DadosNome, layout: Layout = LAYOUT_PADRAO) -> str:
    """Nome final do arquivo."""
    return juntar_partes(montar_partes(dados, layout), dados.extensao, layout)


def descrever_layout(layout: Layout = LAYOUT_PADRAO) -> str:
    """Padrão legível: '{FILIAL}-NF{NÚMERO}-{FORNECEDOR}-…-DD.MM.AAAA.ext'."""
    partes = []
    for chave in layout.segmentos:
        if chave == "numeroNf":
            partes.append(f"{layout.prefixo_nf}{{NÚMERO}}")
        elif chave == "vencimento":
            partes.append(layout.formato_vencimento)
        else:
            partes.append(SEGMENTOS[chave].formato)
    return f"{layout.separador.join(partes)}.ext"


def montar_pasta_destino(departamento: str | None, filial: str | None) -> str:
    """Pasta prevista para o documento: /DOCUMENTOS/{AREA}/{FILIAL}/"""
    return f"/DOCUMENTOS/{departamento or '—'}/{filial or '—'}/"
