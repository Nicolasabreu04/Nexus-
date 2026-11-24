"""Mesmos casos de tests/regras/cnpj-mascaras-datas.test.js do frontend."""

import pytest

from app.regras.cnpj import mascarar_cnpj, normalizar_cnpj, validar_cnpj


@pytest.mark.parametrize(
    "cnpj",
    [
        "11.222.333/0001-81",
        "11222333000181",
        "11.222.333/0005-05",  # 1º dígito verificador = 0 (resto < 2)
        "11.222.333/0018-20",  # 2º dígito verificador = 0
        "12.ABC.345/01DE-35",  # alfanumérico (julho/2026)
        "12.abc.345/01de-35",  # minúsculas
    ],
)
def test_aceita_cnpj_valido(cnpj):
    assert validar_cnpj(cnpj)


@pytest.mark.parametrize(
    "cnpj",
    [
        "11.222.333/0005-15",
        "11.222.333/0001-82",
        "12.ABC.345/01DE-36",
        "11.111.111/1111-11",  # sequência repetida
        "11.222.333/0001",  # incompleto
        "12.ABC.345/01DE-3A",  # letra no dígito verificador
        "",
        None,
    ],
)
def test_recusa_cnpj_invalido(cnpj):
    assert not validar_cnpj(cnpj)


def test_normaliza_e_mascara():
    assert normalizar_cnpj("11.222.333/0001-81999") == "11222333000181"
    assert normalizar_cnpj("12.abc.345/01de-35") == "12ABC34501DE35"
    assert mascarar_cnpj("12abc34501de35") == "12.ABC.345/01DE-35"
