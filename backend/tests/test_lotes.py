import csv
import io
import json
import zipfile

from tests.auxiliares import NOME_ESPERADO, NOTA, NOTA_PDF, PDF, USUARIO, XML


def enviar_lote(cliente, itens):
    """itens: lista de (nome do arquivo, conteúdo, dados)."""
    return cliente.post(
        "/api/lotes",
        files=[("arquivos", (nome, conteudo, "application/octet-stream")) for nome, conteudo, _ in itens],
        data={"dados": json.dumps([dados for _, _, dados in itens])},
        headers=USUARIO,
    )


def ler_zip(resposta) -> zipfile.ZipFile:
    assert resposta.status_code == 200
    assert resposta.headers["content-type"] == "application/zip"
    assert resposta.headers["content-disposition"].startswith('attachment; filename="NEXUS-NF_')
    return zipfile.ZipFile(io.BytesIO(resposta.content))


def linhas_do_indice(arquivo_zip: zipfile.ZipFile) -> list[dict]:
    texto = arquivo_zip.read("indice.csv").decode("utf-8-sig")
    return list(csv.DictReader(io.StringIO(texto), delimiter=";"))


def test_lote_registra_cada_nota_e_informa_as_recusas(cliente):
    resposta = enviar_lote(
        cliente,
        [
            ("nota.xml", XML, NOTA),
            ("danfe.pdf", PDF, NOTA_PDF),
            ("repetida.xml", XML, NOTA),  # mesma nota do primeiro item
            ("planilha.xlsx", b"PK", NOTA),
        ],
    )
    assert resposta.status_code == 200
    lote = resposta.json()
    assert lote["id"].startswith("lot-")
    assert (lote["totalArquivos"], lote["totalRegistrados"]) == (4, 2)
    assert lote["criadoPor"] == "Administrador NEXUS"

    sucesso = [i for i in lote["itens"] if i["sucesso"]]
    assert [i["documento"]["nomeFinal"] for i in sucesso] == [
        NOME_ESPERADO,
        "REC-NF4522-PAPELARIA-OPE-OC4500123456-BB-15.12.2026.pdf",
    ]
    assert all(i["documento"]["loteId"] == lote["id"] for i in sucesso)

    recusas = {i["arquivo"]: i["erro"] for i in lote["itens"] if not i["sucesso"]}
    assert recusas["repetida.xml"]["campo"] == "chaveAcesso"
    assert recusas["planilha.xlsx"] == {"mensagem": '"planilha.xlsx": envie um arquivo PDF ou XML.', "campo": "arquivo"}

    # O histórico registra que veio em lote.
    eventos = cliente.get(f"/api/documentos/{sucesso[0]['documento']['id']}/historico").json()
    assert eventos[0]["detalhe"] == "Enviado em lote com 4 arquivo(s) (nota.xml)"


def test_zip_do_lote_com_pastas_e_indice(cliente):
    lote = enviar_lote(cliente, [("nota.xml", XML, NOTA), ("danfe.pdf", PDF, NOTA_PDF)]).json()

    arquivo_zip = ler_zip(cliente.get(f"/api/lotes/{lote['id']}/zip"))
    nomes = set(arquivo_zip.namelist())
    assert nomes == {
        f"DOCUMENTOS/ADM/REC/{NOME_ESPERADO}",
        "DOCUMENTOS/OPE/REC/REC-NF4522-PAPELARIA-OPE-OC4500123456-BB-15.12.2026.pdf",
        "indice.csv",
    }
    assert arquivo_zip.read(f"DOCUMENTOS/ADM/REC/{NOME_ESPERADO}") == XML

    indice = linhas_do_indice(arquivo_zip)
    assert [(linha["Nome original"], linha["Nome final"]) for linha in indice] == [
        ("nota.xml", NOME_ESPERADO),
        ("danfe.pdf", "REC-NF4522-PAPELARIA-OPE-OC4500123456-BB-15.12.2026.pdf"),
    ]
    assert indice[0]["Vencimento"] == "15/12/2026"
    assert indice[0]["Situação no ZIP"] == "Incluído"


def test_zip_plano_coloca_tudo_na_raiz(cliente):
    lote = enviar_lote(cliente, [("nota.xml", XML, NOTA), ("danfe.pdf", PDF, NOTA_PDF)]).json()
    arquivo_zip = ler_zip(cliente.get(f"/api/lotes/{lote['id']}/zip?estrutura=plana"))
    assert all("/" not in nome for nome in arquivo_zip.namelist())


def test_lote_sem_nenhuma_nota_valida_nao_fica_salvo(cliente):
    lote = enviar_lote(cliente, [("a.txt", b"x", NOTA)]).json()
    assert lote["id"] is None
    assert lote["totalRegistrados"] == 0


def test_lote_invalido(cliente):
    r = cliente.post(
        "/api/lotes",
        files=[("arquivos", ("a.xml", XML)), ("arquivos", ("b.pdf", PDF))],
        data={"dados": json.dumps([NOTA])},  # 2 arquivos, 1 item de dados
    )
    assert r.status_code == 422
    assert r.json()["campo"] == "dados"
    assert cliente.get("/api/lotes/lot-nao-existe").status_code == 404


def test_lote_consultado_depois(cliente):
    criado = enviar_lote(cliente, [("nota.xml", XML, NOTA)]).json()
    consultado = cliente.get(f"/api/lotes/{criado['id']}").json()
    assert consultado["totalRegistrados"] == 1
    assert consultado["itens"][0]["documento"]["nomeFinal"] == NOME_ESPERADO


def test_zip_de_documentos_escolhidos_inclui_aviso_dos_sem_arquivo(cliente):
    doc = cliente.post(
        "/api/documentos",
        files={"arquivo": ("nota.xml", XML)},
        data={"dados": json.dumps(NOTA)},
    ).json()
    demo = cliente.get("/api/documentos?status=processado&porPagina=200").json()["itens"]
    demo = next(d for d in demo if not d["arquivoDisponivel"])

    arquivo_zip = ler_zip(cliente.post("/api/documentos/zip", json={"ids": [doc["id"], demo["id"]]}))
    assert f"DOCUMENTOS/ADM/REC/{NOME_ESPERADO}" in arquivo_zip.namelist()
    situacoes = [linha["Situação no ZIP"] for linha in linhas_do_indice(arquivo_zip)]
    assert situacoes == ["Incluído", "Sem arquivo (dado demonstrativo)"]

    assert cliente.post("/api/documentos/zip", json={"ids": []}).status_code == 422
    assert cliente.post("/api/documentos/zip", json={"ids": ["doc-x"]}).status_code == 404
