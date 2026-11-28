"""Uso de um cadastro nos documentos registrados (quantos documentos e o mais recente).

Mesmo resultado de ``src/services/api/uso.js``, calculado no banco (COUNT / GROUP BY).
"""

from datetime import datetime
from typing import Literal

from pydantic import BaseModel
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.esquemas.comum import ModeloApi
from app.modelos import Documento
from app.regras.dominio import DEPARTAMENTOS

CampoUso = Literal["filial", "fornecedor"]


class Uso(BaseModel):
    total_documentos: int = 0
    ultimo_documento_em: datetime | None = None


class UsoPorDepartamento(ModeloApi):
    sigla: str
    nome: str
    quantidade: int


class DocumentoRecente(ModeloApi):
    id: str
    numero_nf: str
    nome: str
    recebido_em: datetime
    status: str


class UsoDetalhado(ModeloApi):
    total_documentos: int
    ultimo_documento_em: datetime | None
    por_departamento: list[UsoPorDepartamento]
    recentes: list[DocumentoRecente]


def _coluna(campo: CampoUso):
    return Documento.filial if campo == "filial" else Documento.fornecedor


def uso_do_cadastro(sessao: Session, campo: CampoUso, valor: str) -> Uso:
    """Uso de uma sigla de filial ou de um nome padronizado de fornecedor."""
    total, ultimo = sessao.execute(
        select(func.count(), func.max(Documento.recebido_em)).where(_coluna(campo) == valor)
    ).one()
    return Uso(total_documentos=total, ultimo_documento_em=ultimo)


def uso_por_valor(sessao: Session, campo: CampoUso) -> dict[str, Uso]:
    """Uso de todos os cadastros de uma vez (uma consulta só, para as listagens)."""
    coluna = _coluna(campo)
    linhas = sessao.execute(select(coluna, func.count(), func.max(Documento.recebido_em)).group_by(coluna))
    return {valor: Uso(total_documentos=total, ultimo_documento_em=ultimo) for valor, total, ultimo in linhas}


def detalhar_uso(sessao: Session, campo: CampoUso, valor: str) -> UsoDetalhado:
    """Resumo completo, exibido em "Consultar informações"."""
    resumo = uso_do_cadastro(sessao, campo, valor)
    por_area = dict(
        sessao.execute(
            select(Documento.departamento, func.count()).where(_coluna(campo) == valor).group_by(Documento.departamento)
        ).all()
    )
    recentes = sessao.scalars(
        select(Documento).where(_coluna(campo) == valor).order_by(Documento.recebido_em.desc()).limit(5)
    )
    return UsoDetalhado(
        total_documentos=resumo.total_documentos,
        ultimo_documento_em=resumo.ultimo_documento_em,
        por_departamento=[
            UsoPorDepartamento(sigla=sigla, nome=nome, quantidade=por_area.get(sigla, 0))
            for sigla, nome in DEPARTAMENTOS.items()
        ],
        recentes=[
            DocumentoRecente(
                id=d.id,
                numero_nf=d.numero_nf,
                nome=d.nome_final or d.arquivo_nome_original,
                recebido_em=d.recebido_em,
                status=d.status,
            )
            for d in recentes
        ],
    )


def contar_documentos_nomeados(sessao: Session) -> int:
    """Quantos documentos já foram renomeados (com qualquer versão do layout)."""
    return sessao.scalar(select(func.count()).where(Documento.nome_final.is_not(None))) or 0
