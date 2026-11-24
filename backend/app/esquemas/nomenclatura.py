"""Formatos do layout da renomeação (espelham ``src/schemas/nomenclaturaSchema.js``)."""

import re
from datetime import date, datetime
from typing import Annotated

from pydantic import AfterValidator

from app.esquemas.comum import ModeloApi, erro_validacao
from app.regras.nomenclatura import (
    FORMATOS_VENCIMENTO,
    SEGMENTOS,
    SEGMENTOS_OBRIGATORIOS,
    SEPARADORES,
    Layout,
)


def _validar_segmentos(lista: list[str]) -> list[str]:
    desconhecidas = [chave for chave in lista if chave not in SEGMENTOS]
    if desconhecidas:
        raise erro_validacao(f"Parte desconhecida: {', '.join(desconhecidas)}.")
    if len(lista) < 2:
        raise erro_validacao("Inclua ao menos duas partes.")
    if len(set(lista)) != len(lista):
        raise erro_validacao("Cada parte pode aparecer uma única vez.")
    if not all(chave in lista for chave in SEGMENTOS_OBRIGATORIOS):
        raise erro_validacao("O número da NF e o fornecedor são obrigatórios: eles identificam a nota.")
    return lista


def _validar_separador(valor: str) -> str:
    if valor not in SEPARADORES:
        raise erro_validacao("Escolha um separador.")
    return valor


def _validar_prefixo(valor: str) -> str:
    valor = valor.strip().upper()
    if not re.fullmatch(r"[A-Z]{0,5}", valor):
        raise erro_validacao("Use até 5 letras maiúsculas (ou deixe vazio).")
    return valor


def _validar_formato(valor: str) -> str:
    if valor not in FORMATOS_VENCIMENTO:
        raise erro_validacao("Escolha o formato da data.")
    return valor


class LayoutEntrada(ModeloApi):
    segmentos: Annotated[list[str], AfterValidator(_validar_segmentos)]
    separador: Annotated[str, AfterValidator(_validar_separador)]
    prefixo_nf: Annotated[str, AfterValidator(_validar_prefixo)] = ""
    formato_vencimento: Annotated[str, AfterValidator(_validar_formato)]

    def como_layout(self) -> Layout:
        return Layout(tuple(self.segmentos), self.separador, self.prefixo_nf, self.formato_vencimento)


class LayoutSaida(ModeloApi):
    versao: int
    segmentos: list[str]
    separador: str
    prefixo_nf: str
    formato_vencimento: str
    atualizado_em: datetime
    atualizado_por: str | None
    descricao: str  # ex.: {FILIAL}-NF{NÚMERO}-…-DD.MM.AAAA.ext
    exemplo: str  # ex.: SSA-NF123456-FRAPORT-OPE-OC987654-BB-30.11.2026.pdf
    documentos_nomeados: int = 0


# ---------- Prévia do nome ----------


class DadosNomeEntrada(ModeloApi):
    """Dados da nota (todos opcionais: as partes vazias aparecem como molde)."""

    filial: str | None = None
    numero_nf: str | None = None
    fornecedor: str | None = None
    departamento: str | None = None
    tipo_referencia: str | None = None
    numero_referencia: str | None = None
    pagamento: str | None = None
    vencimento: date | None = None
    extensao: str | None = None


class PreviaEntrada(ModeloApi):
    dados: DadosNomeEntrada
    layout: LayoutEntrada | None = None  # sem layout: usa o vigente (permite testar um layout antes de salvar)


class ParteSaida(ModeloApi):
    chave: str
    rotulo: str
    valor: str | None
    modelo: str


class PreviaSaida(ModeloApi):
    nome: str
    completo: bool  # todas as partes preenchidas
    partes: list[ParteSaida]
    pasta_destino: str
    descricao_layout: str
    versao_layout: int | None  # None quando a prévia usou um layout ainda não salvo


# ---------- Opções exibidas no editor ----------


class OpcaoSegmento(ModeloApi):
    chave: str
    rotulo: str
    formato: str
    origem: str
    obrigatorio: bool


class Opcao(ModeloApi):
    valor: str
    rotulo: str


class OpcoesLayout(ModeloApi):
    segmentos: list[OpcaoSegmento]
    separadores: list[Opcao]
    formatos_vencimento: list[Opcao]
