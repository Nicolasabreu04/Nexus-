"""Listas fixas do domínio, para o frontend não precisar mantê-las duplicadas."""

from fastapi import APIRouter

from app.esquemas.comum import ModeloApi
from app.esquemas.nomenclatura import Opcao
from app.regras.dominio import DEPARTAMENTOS, FORMAS_PAGAMENTO, TIPOS_REFERENCIA
from app.regras.ufs import SIGLAS_UF

router = APIRouter(tags=["Sistema"])


class Dominios(ModeloApi):
    departamentos: list[Opcao]
    tipos_referencia: list[Opcao]
    formas_pagamento: list[Opcao]
    ufs: list[str]


def _opcoes(itens: dict[str, str]) -> list[Opcao]:
    return [Opcao(valor=valor, rotulo=rotulo) for valor, rotulo in itens.items()]


@router.get("/dominios", summary="Departamentos, tipos de referência, formas de pagamento e UFs")
def dominios() -> Dominios:
    return Dominios(
        departamentos=_opcoes(DEPARTAMENTOS),
        tipos_referencia=_opcoes(TIPOS_REFERENCIA),
        formas_pagamento=_opcoes(FORMAS_PAGAMENTO),
        ufs=list(SIGLAS_UF),
    )
