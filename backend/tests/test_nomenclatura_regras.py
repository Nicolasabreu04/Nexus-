"""Mesmos casos de tests/regras/nomenclatura.test.js do frontend: os dois lados geram nomes idênticos."""

from dataclasses import replace
from datetime import date

import pytest

from app.regras.nomenclatura import (
    EXEMPLO,
    LAYOUT_PADRAO,
    DadosNome,
    Layout,
    descrever_layout,
    gerar_nome,
    juntar_partes,
    montar_partes,
    montar_pasta_destino,
    normalizar_segmento,
    padronizar_fornecedor,
)

EXEMPLO_ENEL = DadosNome(
    filial="SEDE",
    numero_nf="987654",
    fornecedor="ENEL",
    departamento="ADM",
    tipo_referencia="CTT",
    numero_referencia="12345",
    pagamento="DB",
    vencimento=date(2026, 12, 15),
    extensao="pdf",
)


def test_padrao_oficial_dos_exemplos_do_enunciado():
    assert gerar_nome(EXEMPLO) == "SSA-NF123456-FRAPORT-OPE-OC987654-BB-30.11.2026.pdf"
    assert gerar_nome(EXEMPLO_ENEL) == "SEDE-NF987654-ENEL-ADM-CTT12345-DB-15.12.2026.pdf"


def test_pasta_de_destino():
    assert montar_pasta_destino("OPE", "SSA") == "/DOCUMENTOS/OPE/SSA/"
    assert montar_pasta_destino(None, None) == "/DOCUMENTOS/—/—/"


def test_moldes_para_partes_vazias():
    partes = montar_partes(DadosNome(filial="SSA", tipo_referencia="CTT"))
    assert juntar_partes(partes, "pdf") == "SSA-NF000000-FORNECEDOR-AREA-CTT000000-PG-DD.MM.AAAA.pdf"
    assert len([p for p in partes if p.valor]) == 1


def test_normaliza_textos():
    assert normalizar_segmento("Fraport Brasil S.A.") == "FRAPORTBRASILSA"
    assert normalizar_segmento("Licenças & Serviços") == "LICENCASSERVICOS"
    assert normalizar_segmento(None) == ""


def test_usa_o_nome_padronizado_do_cadastro():
    cadastro = [("Fraport", "FRAPORT")]
    assert padronizar_fornecedor("fraport", cadastro) == ("FRAPORT", True)
    assert padronizar_fornecedor("Outro Fornecedor", cadastro) == ("OUTROFORNECEDOR", False)
    assert padronizar_fornecedor("  ", cadastro) == ("", False)


LAYOUT_PERSONALIZADO = Layout(
    segmentos=("departamento", "filial", "fornecedor", "numeroNf", "vencimento"),
    separador="_",
    prefixo_nf="",
    formato_vencimento="AAAAMMDD",
)


def test_layout_configuravel():
    assert gerar_nome(replace(EXEMPLO, extensao="xml"), LAYOUT_PERSONALIZADO) == "OPE_SSA_FRAPORT_123456_20261130.xml"
    assert descrever_layout(LAYOUT_PERSONALIZADO) == "{ÁREA}_{FILIAL}_{FORNECEDOR}_{NÚMERO}_AAAAMMDD.ext"
    assert descrever_layout(LAYOUT_PADRAO) == (
        "{FILIAL}-NF{NÚMERO}-{FORNECEDOR}-{ÁREA}-{OC|CTT}{NÚMERO}-{BB|DB}-DD.MM.AAAA.ext"
    )


@pytest.mark.parametrize(
    ("formato", "esperado"),
    [
        ("DD-MM-AAAA", "30-11-2026"),
        ("DD.MM.AA", "30.11.26"),
        ("AAAA-MM-DD", "2026-11-30"),
        ("DD.MM.AAAA", "30.11.2026"),
    ],
)
def test_formatos_de_data(formato, esperado):
    nome = gerar_nome(EXEMPLO, replace(LAYOUT_PERSONALIZADO, formato_vencimento=formato))
    assert nome.endswith(f"{esperado}.pdf")
