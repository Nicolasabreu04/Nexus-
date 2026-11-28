import json

from app.modelos import Documento
from tests.auxiliares import NOME_ESPERADO, NOTA, NOTA_PDF, PDF, USUARIO, XML, enviar, operacoes

# ---------- Registro com arquivo ----------


def test_registra_renomeia_e_guarda_o_arquivo_na_pasta_de_destino(cliente, pasta_arquivos):
    resposta = enviar(cliente)
    assert resposta.status_code == 201, resposta.json()
    doc = resposta.json()
    assert doc["nomeFinal"] == NOME_ESPERADO
    assert doc["pastaDestino"] == "/DOCUMENTOS/ADM/REC/"
    assert doc["fornecedor"] == "PAPELARIA"  # nome padronizado do cadastro
    assert doc["status"] == "processado"
    assert doc["responsavel"] == "Administrador NEXUS"
    assert doc["versaoNomenclatura"] == 1
    assert doc["arquivoDisponivel"] is True
    assert doc["arquivoOriginal"] == {"nome": "nota-recebida.xml", "extensao": "xml", "tamanho": len(XML)}
    assert doc["chaveAcesso"] == "26261111222333000181550010000045211123456783"
    assert doc["recebidoEm"].endswith("Z")  # sempre em UTC, com fuso

    guardado = pasta_arquivos / "DOCUMENTOS" / "ADM" / "REC" / NOME_ESPERADO
    assert guardado.read_bytes() == XML
    assert not any((pasta_arquivos / "recebidos").iterdir())  # nada fica para trás

    assert operacoes(cliente, doc["id"]) == [
        "recebimento/sucesso",
        "leitura_automatica/sucesso",
        "classificacao/sucesso",
    ]


def test_baixa_o_arquivo_ja_renomeado(cliente):
    doc = enviar(cliente).json()
    resposta = cliente.get(f"/api/documentos/{doc['id']}/arquivo")
    assert resposta.status_code == 200
    assert resposta.content == XML
    assert NOME_ESPERADO in resposta.headers["content-disposition"]


def test_documento_demonstrativo_nao_tem_arquivo(cliente):
    demo = cliente.get("/api/documentos?porPagina=1").json()["itens"][0]
    assert demo["arquivoDisponivel"] is False
    resposta = cliente.get(f"/api/documentos/{demo['id']}/arquivo")
    assert resposta.status_code == 404


def test_usa_o_layout_vigente_e_registra_a_versao(cliente):
    novo = {"segmentos": ["fornecedor", "numeroNf", "vencimento"], "separador": "_", "prefixoNf": "NF"}
    cliente.put("/api/configuracoes/nomenclatura", json={**novo, "formatoVencimento": "AAAA-MM-DD"})
    doc = enviar(cliente).json()
    assert doc["nomeFinal"] == "PAPELARIA_NF4521_2026-12-15.xml"
    assert doc["versaoNomenclatura"] == 2


# ---------- Duplicidade ----------


def test_recusa_nota_ou_arquivo_repetido(cliente):
    enviar(cliente)

    r = enviar(cliente)
    assert r.status_code == 409
    assert r.json()["campo"] == "chaveAcesso"
    assert "terminada em 23456783" in r.json()["mensagem"]

    r = enviar(cliente, {**NOTA, "chaveAcesso": None}, conteudo=PDF, nome="outra.pdf")
    assert r.status_code == 409
    assert r.json() == {"mensagem": "A NF 4521 de PAPELARIA já está registrada no sistema.", "campo": "numeroNf"}

    r = enviar(cliente, {**NOTA, "chaveAcesso": None, "numeroNf": "9999"})  # mesmo arquivo XML
    assert r.status_code == 409
    assert r.json()["campo"] == "arquivo"
    assert "NF 4521 de PAPELARIA" in r.json()["mensagem"]


# ---------- Validações ----------


def test_valida_dados_e_aponta_o_campo(cliente):
    casos = [
        ({**NOTA, "vencimento": "2026-11-01"}, "vencimento", "O vencimento não pode ser anterior à emissão."),
        ({**NOTA, "numeroNf": "4520"}, "numeroNf", "O número da NF não confere com a chave de acesso."),
        ({**NOTA, "cnpjEmitente": "11.222.333/0005-05"}, "cnpjEmitente", "O CNPJ do emitente não confere"),
        ({**NOTA, "chaveAcesso": "1" * 44}, "chaveAcesso", "Chave de acesso inválida."),
        ({**NOTA, "filial": "XYZ"}, "filial", "A filial XYZ não está cadastrada."),
        ({**NOTA, "departamento": "RH"}, "departamento", "Selecione o departamento responsável."),
        ({**NOTA, "numeroNf": "12a"}, "numeroNf", "Use apenas números (até 9 dígitos)."),
        ({**NOTA, "cnpjEmitente": ""}, "cnpjEmitente", "Informe o CNPJ do emitente."),
        ({**NOTA, "dataEmissao": "2099-01-01", "vencimento": "2099-02-01"}, "dataEmissao", "A emissão não pode"),
        ({k: v for k, v in NOTA.items() if k != "pagamento"}, "pagamento", "Campo obrigatório."),
    ]
    for dados, campo, inicio in casos:
        r = enviar(cliente, dados)
        assert r.status_code in (409, 422), dados
        assert r.json()["campo"] == campo, r.json()
        assert r.json()["mensagem"].startswith(inicio), r.json()


def test_recusa_arquivo_que_nao_e_pdf_nem_xml(cliente):
    r = enviar(cliente, conteudo=b"texto", nome="nota.txt")
    assert (r.status_code, r.json()["campo"]) == (422, "arquivo")
    r = enviar(cliente, conteudo=b"isso nao e um pdf", nome="falso.pdf")
    assert r.json()["mensagem"] == '"falso.pdf" não é um PDF válido.'
    r = enviar(cliente, conteudo=b"", nome="vazio.xml")
    assert r.json()["mensagem"] == '"vazio.xml" está vazio.'


def test_dados_que_nao_sao_json(cliente):
    r = cliente.post("/api/documentos", files={"arquivo": ("n.xml", XML)}, data={"dados": "{quebrado"})
    assert r.status_code == 422


def test_inativa_a_filial_bloqueia_novas_notas(cliente):
    rec = next(f for f in cliente.get("/api/filiais").json() if f["sigla"] == "REC")
    cliente.patch(f"/api/filiais/{rec['id']}/status", json={"ativa": False})
    r = enviar(cliente)
    assert r.json() == {"mensagem": "A filial REC está inativa.", "campo": "filial"}


# ---------- Ciclo de vida ----------


def test_pendente_conferencia_inconsistencia_classificado(cliente):
    pendente = cliente.get("/api/documentos?status=pendente&porPagina=1").json()["itens"][0]
    url = f"/api/documentos/{pendente['id']}"

    r = cliente.post(f"{url}/enviar-conferencia", headers=USUARIO)
    assert r.json()["status"] == "em_conferencia"
    r = cliente.post(f"{url}/enviar-conferencia", headers=USUARIO)
    assert r.status_code == 422
    assert r.json()["mensagem"] == 'Não é possível enviar para conferência: o documento está "Em conferência".'

    r = cliente.post(f"{url}/inconsistencia", json={"observacao": "Valor divergente do pedido"}, headers=USUARIO)
    assert (r.json()["status"], r.json()["observacao"]) == ("inconsistente", "Valor divergente do pedido")

    classificacao = {
        "filial": "SSA",
        "departamento": "OPE",
        "tipoReferencia": "OC",
        "numeroReferencia": "111222",
        "pagamento": "BB",
        "vencimento": pendente["vencimento"],
    }
    r = cliente.post(f"{url}/classificar", json=classificacao, headers=USUARIO)
    corrigido = r.json()
    assert corrigido["status"] == "processado"
    assert corrigido["observacao"] is None
    assert corrigido["nomeFinal"].startswith(f"SSA-NF{pendente['numeroNf']}-")
    assert "-OPE-OC111222-BB-" in corrigido["nomeFinal"]

    assert operacoes(cliente, pendente["id"])[-3:] == [
        "envio_conferencia/pendente",
        "validacao/falha",
        "classificacao/sucesso",
    ]
    r = cliente.post(f"{url}/inconsistencia", json={"observacao": "Teste depois"})
    assert r.status_code == 422
    assert "Processado" in r.json()["mensagem"]


def test_classificar_move_o_arquivo_para_a_nova_pasta(cliente, sessao, pasta_arquivos):
    doc = enviar(cliente).json()
    registrado = sessao.get(Documento, doc["id"])
    registrado.status = "pendente"  # simula uma nota que chegou e aguarda conferência
    sessao.commit()

    dados = {
        "filial": "SSA",
        "departamento": "TI",
        "tipoReferencia": "CTT",
        "numeroReferencia": "77",
        "pagamento": "DB",
    }
    r = cliente.post(f"/api/documentos/{doc['id']}/classificar", json={**dados, "vencimento": "2026-12-20"})
    novo = r.json()
    assert novo["pastaDestino"] == "/DOCUMENTOS/TI/SSA/"
    assert (pasta_arquivos / "DOCUMENTOS" / "TI" / "SSA" / novo["nomeFinal"]).read_bytes() == XML
    assert not (pasta_arquivos / "DOCUMENTOS" / "ADM" / "REC" / NOME_ESPERADO).exists()


def test_valida_classificacao_e_observacao(cliente):
    pendente = cliente.get("/api/documentos?status=pendente&porPagina=1").json()["itens"][0]
    url = f"/api/documentos/{pendente['id']}"
    r = cliente.post(f"{url}/inconsistencia", json={"observacao": "ruim"})
    assert r.json()["mensagem"] == "Descreva o problema encontrado (ao menos 5 caracteres)."
    dados = {"filial": "SSA", "departamento": "OPE", "tipoReferencia": "OC", "numeroReferencia": "1", "pagamento": "BB"}
    r = cliente.post(f"{url}/classificar", json={**dados, "vencimento": "2000-01-01"})
    assert r.json()["campo"] == "vencimento"
    assert cliente.post("/api/documentos/doc-nao-existe/enviar-conferencia").status_code == 404


# ---------- Listagem, pendências e uso ----------


def test_filtra_ordena_e_pagina(cliente):
    pagina = cliente.get("/api/documentos?porPagina=10").json()
    assert pagina["porPagina"] == 10 and len(pagina["itens"]) == 10
    assert pagina["total"] > 200
    recebidos = [d["recebidoEm"] for d in pagina["itens"]]
    assert recebidos == sorted(recebidos, reverse=True)

    abertos = cliente.get("/api/documentos?status=pendente,em_conferencia&porPagina=200").json()
    assert {d["status"] for d in abertos["itens"]} <= {"pendente", "em_conferencia"}

    ssa_ope = cliente.get("/api/documentos?filial=SSA&departamento=OPE&porPagina=200").json()["itens"]
    assert ssa_ope and all((d["filial"], d["departamento"]) == ("SSA", "OPE") for d in ssa_ope)

    por_numero = [int(d["numeroNf"]) for d in cliente.get("/api/documentos?ordem=numero&porPagina=50").json()["itens"]]
    assert por_numero == sorted(por_numero)

    alem_do_fim = cliente.get("/api/documentos?pagina=9999&porPagina=50").json()
    assert alem_do_fim["pagina"] == alem_do_fim["totalPaginas"]


def test_busca_por_texto_e_vencimento(cliente):
    enviar(cliente)
    encontrados = cliente.get("/api/documentos?q=nf4521").json()["itens"]
    assert [d["numeroNf"] for d in encontrados] == ["4521"]

    proximos = cliente.get("/api/documentos?vencimento=proximo&porPagina=200").json()["itens"]
    vencidos = cliente.get("/api/documentos?vencimento=vencido&porPagina=200").json()["itens"]
    assert proximos and vencidos
    assert max(d["vencimento"] for d in vencidos) < min(d["vencimento"] for d in proximos)


def test_pendencias_batem_com_a_listagem(cliente):
    pendencias = cliente.get("/api/documentos/pendencias").json()
    abertos = cliente.get("/api/documentos?status=pendente,em_conferencia,inconsistente&porPagina=1").json()
    assert pendencias["total"] == abertos["total"] > 0
    assert set(pendencias["porStatus"]) == {"pendente", "em_conferencia", "inconsistente"}


def test_uso_dos_cadastros_agora_conta_os_documentos(cliente):
    ssa = next(f for f in cliente.get("/api/filiais").json() if f["sigla"] == "SSA")
    assert ssa["totalDocumentos"] > 0

    r = cliente.put(
        f"/api/filiais/{ssa['id']}", json={"nome": "Salvador", "sigla": "SAL", "cidade": "Salvador", "uf": "BA"}
    )
    assert r.status_code == 422
    assert r.json()["campo"] == "sigla"

    uso = cliente.get(f"/api/filiais/{ssa['id']}/uso").json()
    assert sum(d["quantidade"] for d in uso["porDepartamento"]) == ssa["totalDocumentos"]
    assert len(uso["recentes"]) == 5

    fraport = next(f for f in cliente.get("/api/fornecedores").json() if f["nomePadronizado"] == "FRAPORT")
    assert cliente.get(f"/api/fornecedores/{fraport['id']}/uso").json()["totalDocumentos"] > 0


def test_aponta_fornecedor_sem_cadastro(cliente):
    assert cliente.get("/api/fornecedores/sem-cadastro").json() == []
    enviar(cliente, {**NOTA_PDF, "fornecedor": "Água Mineral Ltda"}, conteudo=PDF, nome="agua.pdf")
    assert cliente.get("/api/fornecedores/sem-cadastro").json() == [
        {"nomePadronizado": "AGUAMINERALLTDA", "totalDocumentos": 1}
    ]


# ---------- Histórico ----------


def test_historico_com_filtros_e_resumo(cliente):
    enviar(cliente)
    historico = cliente.get("/api/historico?porPagina=5").json()
    assert historico["resumo"]["total"] == historico["total"] > 0
    assert historico["itens"][0]["numeroNf"] == "4521"  # o mais recente primeiro

    leituras = cliente.get("/api/historico?operacao=leitura_automatica").json()
    assert leituras["total"] == 1
    assert (
        leituras["itens"][0]["detalhe"]
        == "9 campos lidos do XML, 1 sugerido(s) pelo histórico ou cadastro; dados conferidos pelo usuário"
    )

    falhas = cliente.get("/api/historico?resultado=falha&periodo=tudo").json()
    assert falhas["resumo"]["inconsistencias"] == falhas["total"]


def test_campos_lidos_no_singular_e_origem_manual(cliente):
    doc = enviar(cliente, {**NOTA_PDF, "leituraAutomatica": {"camposLidos": 1, "camposSugeridos": 0}}, PDF, "a.pdf")
    evento = cliente.get(f"/api/documentos/{doc.json()['id']}/historico").json()[1]
    assert evento["detalhe"] == "1 campo lido do PDF; dados conferidos pelo usuário"

    manual = {**NOTA, "origemDados": "manual", "leituraAutomatica": None}
    doc = enviar(cliente, manual).json()
    assert doc["leituraAutomatica"] is None
    assert len(cliente.get(f"/api/documentos/{doc['id']}/historico").json()) == 2


def test_dados_em_json_do_formulario(cliente):
    """O frontend envia multipart com o campo 'dados' em JSON; confere um envio feito "à mão"."""
    r = cliente.post(
        "/api/documentos",
        files={"arquivo": ("nota.xml", XML, "text/xml")},
        data={"dados": json.dumps(NOTA)},
    )
    assert r.status_code == 201
    assert r.json()["responsavel"] == "Administrador NEXUS"  # quem está logado
