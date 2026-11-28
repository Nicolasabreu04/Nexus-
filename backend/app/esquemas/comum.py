"""Base dos esquemas e validações reutilizáveis.

O Python usa ``nome_padronizado``; o JSON usa ``nomePadronizado``, como o frontend.
A conversão é automática nos dois sentidos.
"""

import re
from typing import Annotated

from pydantic import AfterValidator, BaseModel, ConfigDict, ValidationError
from pydantic.alias_generators import to_camel
from pydantic_core import PydanticCustomError

from app.core.erros import ErroDeNegocio, mensagem_validacao
from app.regras.cnpj import normalizar_cnpj, validar_cnpj


class ModeloApi(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True, from_attributes=True)


def validar_json[M: BaseModel](modelo: type[M], texto: str | bytes | dict) -> M:
    """Valida dados que chegam fora do corpo JSON (ex.: o campo ``dados`` de um envio com arquivo).

    Em caso de erro, lança ``ErroDeNegocio`` no formato {mensagem, campo}, como as demais rotas.
    """
    try:
        if isinstance(texto, dict):
            return modelo.model_validate(texto)
        return modelo.model_validate_json(texto)
    except ValidationError as erro:
        primeiro = erro.errors()[0]
        campo = ".".join(str(parte) for parte in primeiro["loc"]) or None
        raise ErroDeNegocio(mensagem_validacao(primeiro), campo=campo) from erro


def erro_validacao(mensagem: str) -> PydanticCustomError:
    # PydanticCustomError mostra a mensagem exatamente como escrita (sem o prefixo "Value error, ").
    return PydanticCustomError("valor_invalido", mensagem)


def texto(rotulo: str, minimo: int, maximo: int):
    """Texto obrigatório com limites de tamanho (mesmas mensagens do formulário)."""

    def validar(valor: str) -> str:
        valor = valor.strip()
        if not valor:
            raise erro_validacao(f"Informe {rotulo}.")
        if len(valor) < minimo:
            raise erro_validacao(f"Use ao menos {minimo} caracteres.")
        if len(valor) > maximo:
            raise erro_validacao(f"Use no máximo {maximo} caracteres.")
        return valor

    return Annotated[str, AfterValidator(validar)]


def codigo(padrao: str, mensagem_vazio: str, mensagem_invalido: str):
    """Sigla/código em maiúsculas que precisa seguir um padrão (ex.: SSA, FRAPORT)."""

    def validar(valor: str) -> str:
        valor = valor.strip().upper()
        if not valor:
            raise erro_validacao(mensagem_vazio)
        if not re.fullmatch(padrao, valor):
            raise erro_validacao(mensagem_invalido)
        return valor

    return Annotated[str, AfterValidator(validar)]


def _validar_cnpj_opcional(valor: str | None) -> str | None:
    if valor is None or not valor.strip():
        return None
    if not validar_cnpj(valor):
        raise erro_validacao("CNPJ inválido. Confira os dígitos.")
    return normalizar_cnpj(valor)


# Aceita com ou sem máscara; guarda só os 14 caracteres. Vazio vira null.
CnpjOpcional = Annotated[str | None, AfterValidator(_validar_cnpj_opcional)]
