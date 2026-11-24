from app.servicos import fornecedores as servico_fornecedores
from app.servicos.uso import Uso

NOVO = {"nome": "Água Mineral (demonstrativo)", "nomePadronizado": "agua", "cnpj": "12.ABC.345/01DE-35"}


def test_lista_os_fornecedores_demonstrativos_sem_cnpj(cliente):
    fornecedores = cliente.get("/api/fornecedores").json()
    nomes = {f["nomePadronizado"] for f in fornecedores}
    assert {"FRAPORT", "ENEL", "PAPELARIA"} <= nomes
    assert len(fornecedores) == 7
    assert all(f["cnpj"] is None for f in fornecedores)  # nunca CNPJ fictício em empresa real


def test_cadastra_com_cnpj_alfanumerico(cliente):
    r = cliente.post("/api/fornecedores", json=NOVO)
    assert r.status_code == 201
    assert r.json()["nomePadronizado"] == "AGUA"
    assert r.json()["cnpj"] == "12ABC34501DE35"


def test_recusa_nome_padronizado_e_cnpj_repetidos(cliente):
    cliente.post("/api/fornecedores", json=NOVO)

    r = cliente.post("/api/fornecedores", json={**NOVO, "nomePadronizado": "FRAPORT", "cnpj": None})
    assert r.status_code == 409
    assert r.json() == {"mensagem": 'O nome padronizado FRAPORT já pertence a "Fraport".', "campo": "nomePadronizado"}

    r = cliente.post("/api/fornecedores", json={**NOVO, "nomePadronizado": "OUTRO", "cnpj": "12ABC34501DE35"})
    assert r.status_code == 409
    assert r.json()["campo"] == "cnpj"


def test_valida_nome_padronizado(cliente):
    r = cliente.post("/api/fornecedores", json={**NOVO, "nomePadronizado": "COM ESPACO"})
    assert r.status_code == 422
    assert r.json()["campo"] == "nomePadronizado"
    assert r.json()["mensagem"].startswith("Use de 2 a 20 letras")


def test_trava_o_nome_padronizado_quando_ha_documentos(cliente, monkeypatch):
    enel = next(f for f in cliente.get("/api/fornecedores").json() if f["nomePadronizado"] == "ENEL")
    monkeypatch.setattr(servico_fornecedores, "uso_do_cadastro", lambda *_: Uso(total_documentos=2))
    r = cliente.put(f"/api/fornecedores/{enel['id']}", json={"nome": "Enel", "nomePadronizado": "ENELCE"})
    assert r.status_code == 422
    assert r.json()["campo"] == "nomePadronizado"


def test_desativa_e_filtra_ativos(cliente):
    enel = next(f for f in cliente.get("/api/fornecedores").json() if f["nomePadronizado"] == "ENEL")
    assert cliente.patch(f"/api/fornecedores/{enel['id']}/status", json={"ativo": False}).json()["ativo"] is False
    ativos = cliente.get("/api/fornecedores?ativos=true").json()
    assert "ENEL" not in {f["nomePadronizado"] for f in ativos}


def test_busca_por_cnpj_para_a_leitura_automatica(cliente, sessao):
    cliente.post("/api/fornecedores", json=NOVO)
    assert servico_fornecedores.buscar_por_cnpj(sessao, "12ABC34501DE35").nome_padronizado == "AGUA"
    assert servico_fornecedores.buscar_por_cnpj(sessao, "11222333000181") is None
