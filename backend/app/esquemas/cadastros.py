"""Formatos de filiais e fornecedores (espelham ``src/schemas/cadastrosSchema.js``)."""

import re
from datetime import datetime
from typing import Annotated

from pydantic import AfterValidator

from app.esquemas.comum import CnpjOpcional, ModeloApi, codigo, erro_validacao, texto
from app.regras.ufs import SIGLAS_UF


def _validar_uf(valor: str) -> str:
    valor = valor.strip().upper()
    if valor not in SIGLAS_UF:
        raise erro_validacao("Selecione o estado.")
    return valor


Uf = Annotated[str, AfterValidator(_validar_uf)]


def _validar_contrato(valor: str | None) -> str | None:
    if valor is None or not valor.strip():
        return None
    valor = valor.strip()
    if not re.fullmatch(r"\d{1,12}", valor):
        raise erro_validacao("Use apenas números (até 12 dígitos).")
    return valor


class UsoResumo(ModeloApi):
    total_documentos: int = 0
    ultimo_documento_em: datetime | None = None


# ---------- Filiais ----------


class FilialEntrada(ModeloApi):
    nome: texto("o nome da filial", 2, 80)
    sigla: codigo(r"[A-Z0-9]{2,6}", "Informe a sigla.", "Use de 2 a 6 letras ou números, sem espaços (ex.: SSA).")
    cnpj: CnpjOpcional = None
    cidade: texto("a cidade", 2, 60)
    uf: Uf


class FilialSaida(UsoResumo):
    id: str
    sigla: str
    nome: str
    cnpj: str | None
    cidade: str
    uf: str
    ativa: bool
    criado_em: datetime
    atualizado_em: datetime


class StatusFilial(ModeloApi):
    ativa: bool


# ---------- Fornecedores ----------


class FornecedorEntrada(ModeloApi):
    nome: texto("o nome do fornecedor", 2, 120)
    nome_padronizado: codigo(
        r"[A-Z0-9]{2,20}",
        "Informe o nome padronizado.",
        "Use de 2 a 20 letras maiúsculas ou números, sem espaços (ex.: FRAPORT).",
    )
    cnpj: CnpjOpcional = None
    # Opcional: quando informado, entra automaticamente como referência (CTT) das notas lidas.
    numero_contrato: Annotated[str | None, AfterValidator(_validar_contrato)] = None


class FornecedorSaida(UsoResumo):
    id: str
    nome: str
    nome_padronizado: str
    cnpj: str | None
    numero_contrato: str | None = None
    ativo: bool
    criado_em: datetime
    atualizado_em: datetime


class StatusFornecedor(ModeloApi):
    ativo: bool
