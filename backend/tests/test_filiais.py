from app.servicos import filiais as servico_filiais
from app.servicos.uso import Uso

NOVA = {"nome": "Fortaleza", "sigla": "for", "cnpj": "11.222.333/0001-81", "cidade": "Fortaleza", "uf": "ce"}


def test_lista_as_filiais_demonstrativas_sem_cnpj(cliente):
    filiais = cliente.get("/api/filiais").json()
    assert [f["sigla"] for f in filiais] == ["HQ2", "MAO", "REC", "SEDE", "SSA"]
    assert all(f["cnpj"] is None for f in filiais)  # nenhum CNPJ fictício
    assert filiais[0].keys() >= {"id", "ativa", "totalDocumentos", "ultimoDocumentoEm", "criadoEm"}


def test_cadastra_normalizando_sigla_cnpj_e_uf(cliente):
    resposta = cliente.post("/api/filiais", json=NOVA)
    assert resposta.status_code == 201
    filial = resposta.json()
    assert filial["sigla"] == "FOR"
    assert filial["cnpj"] == "11222333000181"
    assert filial["uf"] == "CE"
    assert filial["ativa"] is True
    assert filial["id"].startswith("fil-")
    assert cliente.get(f"/api/filiais/{filial['id']}").json()["nome"] == "Fortaleza"


def test_recusa_sigla_e_cnpj_repetidos_apontando_o_campo(cliente):
    cliente.post("/api/filiais", json=NOVA)

    r = cliente.post("/api/filiais", json={**NOVA, "sigla": "SSA", "cnpj": ""})
    assert r.status_code == 409
    assert r.json() == {"mensagem": "Já existe uma filial com a sigla SSA.", "campo": "sigla"}

    r = cliente.post("/api/filiais", json={**NOVA, "sigla": "YYY", "cnpj": "11222333000181"})
    assert r.status_code == 409
    assert r.json()["campo"] == "cnpj"
    assert "FOR" in r.json()["mensagem"]


def test_valida_os_campos_com_as_mesmas_mensagens_do_formulario(cliente):
    casos = [
        ({**NOVA, "sigla": "S A"}, "sigla", "Use de 2 a 6 letras ou números, sem espaços (ex.: SSA)."),
        ({**NOVA, "cnpj": "11.222.333/0001-82"}, "cnpj", "CNPJ inválido. Confira os dígitos."),
        ({**NOVA, "uf": "XX"}, "uf", "Selecione o estado."),
        ({**NOVA, "nome": "  "}, "nome", "Informe o nome da filial."),
        ({**NOVA, "cidade": "x" * 61}, "cidade", "Use no máximo 60 caracteres."),
        ({k: v for k, v in NOVA.items() if k != "nome"}, "nome", "Campo obrigatório."),
    ]
    for corpo, campo, mensagem in casos:
        r = cliente.post("/api/filiais", json=corpo)
        assert r.status_code == 422, corpo
        assert (r.json()["campo"], r.json()["mensagem"]) == (campo, mensagem)


def test_edita_e_permite_manter_a_propria_sigla_e_cnpj(cliente):
    filial = cliente.post("/api/filiais", json=NOVA).json()
    r = cliente.put(f"/api/filiais/{filial['id']}", json={**NOVA, "nome": "Fortaleza Centro"})
    assert r.status_code == 200
    assert r.json()["nome"] == "Fortaleza Centro"
    assert r.json()["atualizadoEm"] >= filial["atualizadoEm"]


def test_trava_a_sigla_quando_ha_documentos(cliente, monkeypatch):
    ssa = next(f for f in cliente.get("/api/filiais").json() if f["sigla"] == "SSA")
    monkeypatch.setattr(servico_filiais, "uso_do_cadastro", lambda *_: Uso(total_documentos=3))

    r = cliente.put(f"/api/filiais/{ssa['id']}", json={**NOVA, "sigla": "SAL", "cnpj": ""})
    assert r.status_code == 422
    assert r.json() == {
        "mensagem": "A sigla não pode ser alterada: há 3 documentos registrados com SSA.",
        "campo": "sigla",
    }
    # Os demais dados podem mudar normalmente.
    r = cliente.put(
        f"/api/filiais/{ssa['id']}", json={**NOVA, "sigla": "SSA", "cnpj": "", "nome": "Salvador Aeroporto"}
    )
    assert r.status_code == 200


def test_desativa_sem_excluir_e_filtra_ativas(cliente):
    mao = next(f for f in cliente.get("/api/filiais").json() if f["sigla"] == "MAO")
    r = cliente.patch(f"/api/filiais/{mao['id']}/status", json={"ativa": False})
    assert r.status_code == 200
    assert r.json()["ativa"] is False

    assert len(cliente.get("/api/filiais").json()) == 5
    assert "MAO" not in [f["sigla"] for f in cliente.get("/api/filiais?ativas=true").json()]


def test_filial_inexistente(cliente):
    for r in (
        cliente.get("/api/filiais/fil-nao-existe"),
        cliente.put("/api/filiais/fil-nao-existe", json=NOVA),
        cliente.patch("/api/filiais/fil-nao-existe/status", json={"ativa": True}),
    ):
        assert r.status_code == 404
        assert r.json()["mensagem"] == "Filial não encontrada."
