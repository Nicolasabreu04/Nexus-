PADRAO = ["filial", "numeroNf", "fornecedor", "departamento", "referencia", "pagamento", "vencimento"]
NOVO_LAYOUT = {
    "segmentos": ["fornecedor", "numeroNf", "vencimento"],
    "separador": "_",
    "prefixoNf": "NF",
    "formatoVencimento": "AAAA-MM-DD",
}
DADOS = {
    "filial": "REC",
    "numeroNf": "4521",
    "fornecedor": "PAPELARIA",
    "departamento": "ADM",
    "tipoReferencia": "OC",
    "numeroReferencia": "4500123456",
    "pagamento": "BB",
    "vencimento": "2026-12-15",
    "extensao": "xml",
}


def test_layout_inicial_e_o_padrao_oficial(cliente):
    layout = cliente.get("/api/configuracoes/nomenclatura").json()
    assert layout["versao"] == 1
    assert layout["segmentos"] == PADRAO
    assert layout["exemplo"] == "SSA-NF123456-FRAPORT-OPE-OC987654-BB-30.11.2026.pdf"
    assert layout["atualizadoPor"] is None
    assert layout["documentosNomeados"] == 0


def test_salvar_cria_nova_versao_e_registra_quem_alterou(cliente):
    r = cliente.put("/api/configuracoes/nomenclatura", json=NOVO_LAYOUT, headers={"X-Usuario": "Mariana Costa"})
    assert r.status_code == 200
    salvo = r.json()
    assert salvo["versao"] == 2
    assert salvo["atualizadoPor"] == "Mariana Costa"
    assert salvo["descricao"] == "{FORNECEDOR}_NF{NÚMERO}_AAAA-MM-DD.ext"
    assert salvo["exemplo"] == "FRAPORT_NF123456_2026-11-30.pdf"

    assert cliente.get("/api/configuracoes/nomenclatura").json()["versao"] == 2
    assert [v["versao"] for v in cliente.get("/api/configuracoes/nomenclatura/versoes").json()] == [2, 1]


def test_salvar_layout_igual_nao_cria_versao(cliente):
    cliente.put("/api/configuracoes/nomenclatura", json=NOVO_LAYOUT)
    r = cliente.put("/api/configuracoes/nomenclatura", json={**NOVO_LAYOUT, "prefixoNf": "nf"})  # vira "NF"
    assert r.json()["versao"] == 2
    assert r.json()["atualizadoPor"] == "Sistema"  # sem cabeçalho X-Usuario


def test_valida_o_layout_com_as_mesmas_regras_do_editor(cliente):
    casos = [
        ({**NOVO_LAYOUT, "segmentos": ["filial", "numeroNf"]}, "segmentos", "O número da NF e o fornecedor"),
        ({**NOVO_LAYOUT, "segmentos": ["numeroNf", "fornecedor", "numeroNf"]}, "segmentos", "Cada parte pode"),
        ({**NOVO_LAYOUT, "segmentos": ["numeroNf"]}, "segmentos", "Inclua ao menos duas partes."),
        ({**NOVO_LAYOUT, "segmentos": ["numeroNf", "fornecedor", "cor"]}, "segmentos", "Parte desconhecida: cor."),
        ({**NOVO_LAYOUT, "prefixoNf": "NF1"}, "prefixoNf", "Use até 5 letras maiúsculas"),
        ({**NOVO_LAYOUT, "separador": "/"}, "separador", "Escolha um separador."),
        ({**NOVO_LAYOUT, "formatoVencimento": "MM/DD"}, "formatoVencimento", "Escolha o formato da data."),
    ]
    for corpo, campo, inicio in casos:
        r = cliente.put("/api/configuracoes/nomenclatura", json=corpo)
        assert r.status_code == 422, corpo
        assert r.json()["campo"] == campo
        assert r.json()["mensagem"].startswith(inicio)
    assert cliente.get("/api/configuracoes/nomenclatura").json()["versao"] == 1


def test_previa_com_o_layout_vigente(cliente):
    previa = cliente.post("/api/nomenclatura/previa", json={"dados": DADOS}).json()
    assert previa["nome"] == "REC-NF4521-PAPELARIA-ADM-OC4500123456-BB-15.12.2026.xml"
    assert previa["completo"] is True
    assert previa["pastaDestino"] == "/DOCUMENTOS/ADM/REC/"
    assert previa["versaoLayout"] == 1


def test_previa_parcial_mostra_moldes(cliente):
    previa = cliente.post("/api/nomenclatura/previa", json={"dados": {"filial": "SSA"}}).json()
    assert previa["nome"] == "SSA-NF000000-FORNECEDOR-AREA-OC000000-PG-DD.MM.AAAA"
    assert previa["completo"] is False
    assert previa["partes"][0] == {"chave": "filial", "rotulo": "Filial", "valor": "SSA", "modelo": "FILIAL"}


def test_previa_testa_layout_antes_de_salvar(cliente):
    previa = cliente.post("/api/nomenclatura/previa", json={"dados": DADOS, "layout": NOVO_LAYOUT}).json()
    assert previa["nome"] == "PAPELARIA_NF4521_2026-12-15.xml"
    assert previa["versaoLayout"] is None
    assert cliente.get("/api/configuracoes/nomenclatura").json()["versao"] == 1  # nada foi salvo


def test_previa_recusa_data_invalida(cliente):
    r = cliente.post("/api/nomenclatura/previa", json={"dados": {**DADOS, "vencimento": "2026-02-31"}})
    assert r.status_code == 422
    assert r.json()["campo"] == "dados.vencimento"


def test_opcoes_e_dominios(cliente):
    opcoes = cliente.get("/api/configuracoes/nomenclatura/opcoes").json()
    assert [s["chave"] for s in opcoes["segmentos"]] == PADRAO
    assert {s["chave"] for s in opcoes["segmentos"] if s["obrigatorio"]} == {"numeroNf", "fornecedor"}
    assert [f["valor"] for f in opcoes["formatosVencimento"]][0] == "DD.MM.AAAA"

    dominios = cliente.get("/api/dominios").json()
    assert [d["valor"] for d in dominios["departamentos"]] == ["ADM", "OPE", "TI"]
    assert [d["valor"] for d in dominios["formasPagamento"]] == ["BB", "DB"]
    assert len(dominios["ufs"]) == 27
