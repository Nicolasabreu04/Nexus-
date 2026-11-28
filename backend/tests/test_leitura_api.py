from app.modelos import Documento, Filial, Fornecedor
from tests.auxiliares import NOME_ESPERADO, NOTA, PDF, XML, enviar


def ler(cliente, conteudo=XML, nome="nota.xml"):
    resposta = cliente.post("/api/documentos/leitura", files={"arquivo": (nome, conteudo)})
    assert resposta.status_code == 200, resposta.json()
    return resposta.json()


def test_le_o_xml_e_completa_com_o_historico(cliente):
    leitura = ler(cliente)
    assert leitura["origem"] == "xml"
    assert leitura["tipoDocumento"] == "NF-e"
    assert leitura["chaveAcesso"] == "26261111222333000181550010000045211123456783"

    campos = leitura["campos"]
    assert campos["numeroNf"] == "4521"
    assert campos["fornecedor"] == "Papelaria (demonstrativo)"  # nome do cadastro, achado pelo nome
    assert campos["dataEmissao"] == "2026-11-20"
    assert campos["vencimento"] == "2026-12-15"
    assert campos["departamento"] == "ADM"  # não está na nota: veio do histórico da PAPELARIA

    assert leitura["fornecedorIdentificado"]["nomePadronizado"] == "PAPELARIA"
    assert leitura["fornecedorIdentificado"]["por"] == "nome"
    assert leitura["origens"]["numeroNf"] == "documento"
    assert leitura["origens"]["departamento"] == "historico"
    assert leitura["baseHistorico"]["total"] > 0
    assert leitura["leituraAutomatica"]["camposSugeridos"] >= 1
    assert leitura["duplicidade"] is None


def test_previa_do_nome_e_mesma_do_registro(cliente):
    leitura = ler(cliente)
    campos = {**leitura["campos"], "filial": "REC"}  # o usuário escolhe a filial na conferência
    dados = {
        **NOTA,
        **{k: v for k, v in campos.items() if v},
        "chaveAcesso": leitura["chaveAcesso"],
        "leituraAutomatica": leitura["leituraAutomatica"],
    }
    registrado = enviar(cliente, dados).json()
    assert registrado["nomeFinal"] == NOME_ESPERADO
    assert registrado["fornecedor"] == "PAPELARIA"


def test_identifica_fornecedor_e_filial_pelo_cnpj(cliente, sessao):
    papelaria = sessao.query(Fornecedor).filter_by(nome_padronizado="PAPELARIA").one()
    papelaria.cnpj = "11222333000181"
    sessao.query(Filial).filter_by(sigla="REC").one().cnpj = "12ABC34501DE35"
    sessao.commit()

    leitura = ler(cliente)
    assert leitura["fornecedorIdentificado"]["por"] == "cnpj"
    assert leitura["filialIdentificada"]["sigla"] == "REC"
    assert leitura["campos"]["filial"] == "REC"
    assert leitura["origens"]["filial"] == "documento"
    # Sem contrato cadastrado, a referência fica em branco (a OC impressa na nota é ignorada).
    assert leitura["previa"]["completo"] is False
    assert leitura["previa"]["nome"] == "REC-NF4521-PAPELARIA-ADM-OC000000-BB-15.12.2026.xml"


def test_referencia_em_branco_sem_contrato_cadastrado(cliente):
    leitura = ler(cliente)  # o XML traz o pedido 4500123456
    assert leitura["campos"]["tipoReferencia"] is None
    assert leitura["campos"]["numeroReferencia"] is None
    assert "numeroReferencia" not in leitura["origens"]


def test_contrato_do_cadastro_vira_a_referencia(cliente):
    papelaria = next(f for f in cliente.get("/api/fornecedores").json() if f["nomePadronizado"] == "PAPELARIA")
    r = cliente.put(
        f"/api/fornecedores/{papelaria['id']}",
        json={"nome": papelaria["nome"], "nomePadronizado": "PAPELARIA", "numeroContrato": "55123"},
    )
    assert r.json()["numeroContrato"] == "55123"

    leitura = ler(cliente)
    assert (leitura["campos"]["tipoReferencia"], leitura["campos"]["numeroReferencia"]) == ("CTT", "55123")
    assert leitura["origens"]["numeroReferencia"] == "cadastro"
    assert "-CTT55123-" in leitura["previa"]["nome"]


def test_numero_do_contrato_so_aceita_digitos(cliente):
    r = cliente.post("/api/fornecedores", json={"nome": "Teste", "nomePadronizado": "TESTE", "numeroContrato": "CT-1"})
    assert (r.status_code, r.json()["campo"]) == (422, "numeroContrato")
    r = cliente.post("/api/fornecedores", json={"nome": "Teste", "nomePadronizado": "TESTE", "numeroContrato": ""})
    assert r.json()["numeroContrato"] is None


def test_filial_sugerida_so_quando_as_ultimas_notas_foram_para_a_mesma(cliente, sessao):
    for documento in sessao.query(Documento).filter_by(fornecedor="PAPELARIA"):
        documento.filial = "MAO"
    sessao.commit()
    assert ler(cliente)["campos"]["filial"] == "MAO"

    # O histórico considera só notas já renomeadas.
    renomeadas = sessao.query(Documento).filter(Documento.fornecedor == "PAPELARIA", Documento.nome_final.is_not(None))
    primeiro = renomeadas.order_by(Documento.recebido_em.desc()).first()
    primeiro.filial = "SSA"
    sessao.commit()
    leitura = ler(cliente)
    assert leitura["campos"]["filial"] is None  # notas recentes divididas entre filiais: sem sugestão


def test_avisa_nota_ja_registrada_antes_do_registro(cliente):
    enviar(cliente)
    leitura = ler(cliente)
    assert leitura["duplicidade"]["campo"] == "chaveAcesso"
    assert NOME_ESPERADO in leitura["duplicidade"]["mensagem"]


def test_le_o_pdf_do_danfe(cliente):
    leitura = ler(cliente, PDF, "danfe.pdf")
    assert leitura["origem"] == "pdf"
    assert leitura["tipoDocumento"] == "DANFE"
    assert leitura["campos"]["numeroNf"] == "4521"
    assert leitura["campos"]["fornecedor"] == "Papelaria (demonstrativo)"  # 'PAPELARIA EXEMPLO…' começa com PAPELARIA
    assert leitura["avisos"][0].startswith("Leitura de PDF é aproximada")


def test_arquivo_invalido(cliente):
    r = cliente.post("/api/documentos/leitura", files={"arquivo": ("nota.docx", b"PK")})
    assert (r.status_code, r.json()["campo"]) == (422, "arquivo")
    leitura = ler(cliente, b"<pedido/>", "outro.xml")
    assert leitura["tipoDocumento"] is None
    assert leitura["leituraAutomatica"] is None
    assert "não foi reconhecido" in leitura["avisos"][0]


def test_leitura_em_lote_aponta_repetidas_no_proprio_lote(cliente):
    resposta = cliente.post(
        "/api/lotes/leitura",
        files=[
            ("arquivos", ("nota.xml", XML)),
            ("arquivos", ("danfe.pdf", PDF)),  # mesma nota (mesma chave), em PDF
            ("arquivos", ("planilha.xlsx", b"PK")),
        ],
    )
    itens = resposta.json()
    assert [i["sucesso"] for i in itens] == [True, True, False]
    assert itens[0]["leitura"]["duplicidade"] is None
    assert itens[1]["leitura"]["duplicidade"]["mensagem"] == "Mesma nota do arquivo nota.xml, neste lote."
    assert itens[2]["erro"]["campo"] == "arquivo"
