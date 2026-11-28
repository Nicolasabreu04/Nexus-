"""Histórico de processamento (substitui ``src/services/historicoService.js``)."""

from datetime import date
from typing import Annotated, Literal

from fastapi import APIRouter, Query

from app.api.dependencias import SessaoDb
from app.esquemas.documentos import PaginaHistorico
from app.servicos import historico

router = APIRouter(prefix="/historico", tags=["Histórico"])


@router.get("", summary="Eventos de processamento, com filtros e resumo")
def listar(
    sessao: SessaoDb,
    q: str = "",
    periodo: Literal["tudo", "7d", "30d", "mes", "90d", "personalizado"] = "30d",
    de: date | None = None,
    ate: date | None = None,
    filial: str = "",
    departamento: str = "",
    operacao: str = "",
    resultado: str = "",
    pagina: Annotated[int, Query(ge=1)] = 1,
    por_pagina: Annotated[int, Query(alias="porPagina", ge=1, le=500)] = 50,
) -> PaginaHistorico:
    """Abre nos últimos 30 dias, como a tela Histórico. O `resumo` considera todos os filtros."""
    return historico.listar_eventos(
        sessao,
        q=q,
        periodo=periodo,
        de=de,
        ate=ate,
        filial=filial,
        departamento=departamento,
        operacao=operacao,
        resultado=resultado,
        pagina=pagina,
        por_pagina=por_pagina,
    )
