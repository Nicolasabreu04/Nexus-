"""Uso de um cadastro nos documentos registrados (quantos documentos e o mais recente).

A tabela de documentos chega na etapa B4. Até lá, nenhum cadastro tem documentos:
as funções já existem com a assinatura final, para que filiais e fornecedores
apliquem desde agora a regra de "sigla travada quando há documentos".
"""

from datetime import datetime
from typing import Literal

from pydantic import BaseModel
from sqlalchemy.orm import Session

CampoUso = Literal["filial", "fornecedor"]


class Uso(BaseModel):
    total_documentos: int = 0
    ultimo_documento_em: datetime | None = None


def uso_do_cadastro(sessao: Session, campo: CampoUso, valor: str) -> Uso:  # noqa: ARG001
    """Uso de uma sigla de filial ou de um nome padronizado de fornecedor."""
    return Uso()


def contar_documentos_nomeados(sessao: Session) -> int:  # noqa: ARG001
    """Quantos documentos já foram renomeados (com qualquer versão do layout)."""
    return 0


def uso_por_valor(sessao: Session, campo: CampoUso) -> dict[str, Uso]:  # noqa: ARG001
    """Uso de todos os cadastros de uma vez (uma consulta só, para as listagens)."""
    return {}
