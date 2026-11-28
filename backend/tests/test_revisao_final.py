"""Itens da revisão final (B9): backup, proteção do índice CSV e documentação do /docs."""

import csv
import io
import json
import sqlite3
import zipfile

from app.db.backup import fazer_backup
from app.servicos.exportacao import celula_segura
from tests.auxiliares import NOTA, XML


def test_celulas_do_indice_nao_viram_formula_no_excel():
    assert celula_segura('=HYPERLINK("http://x")') == '\'=HYPERLINK("http://x")'
    for perigoso in ("+1", "-1", "@SOMA(1)", "\tA"):
        assert celula_segura(perigoso).startswith("'")
    assert celula_segura("REC-NF4521.xml") == "REC-NF4521.xml"
    assert celula_segura(None) == ""


def test_zip_protege_nome_de_arquivo_malicioso(cliente):
    doc = cliente.post(
        "/api/documentos",
        files={"arquivo": ("=CMD.xml", XML)},
        data={"dados": json.dumps(NOTA)},
    ).json()
    resposta = cliente.post("/api/documentos/zip", json={"ids": [doc["id"]]})
    indice = zipfile.ZipFile(io.BytesIO(resposta.content)).read("indice.csv").decode("utf-8-sig")
    linha = list(csv.DictReader(io.StringIO(indice), delimiter=";"))[0]
    assert linha["Nome original"] == "'=CMD.xml"


def test_backup_com_banco_e_arquivos(cliente, tmp_path, monkeypatch, pasta_arquivos):
    from app.core import config as modulo_config

    enviar = cliente.post("/api/documentos", files={"arquivo": ("n.xml", XML)}, data={"dados": json.dumps(NOTA)})
    assert enviar.status_code == 201

    # Banco SQLite de verdade (os testes usam banco em memória).
    banco = tmp_path / "nexus-nf.db"
    with sqlite3.connect(banco) as conexao:
        conexao.execute("create table teste (x)")
        conexao.execute("insert into teste values (42)")
    configuracoes = modulo_config.obter_configuracoes()
    monkeypatch.setattr(configuracoes, "database_url", f"sqlite:///{banco.as_posix()}")

    arquivo = fazer_backup(tmp_path / "backups")
    assert arquivo.name.startswith("nexus-nf_backup_") and arquivo.suffix == ".zip"
    nomes = zipfile.ZipFile(arquivo).namelist()
    assert "banco/nexus-nf.db" in nomes
    assert any(n.startswith("armazenamento/DOCUMENTOS/ADM/REC/") for n in nomes)

    copia = tmp_path / "restaurado.db"
    copia.write_bytes(zipfile.ZipFile(arquivo).read("banco/nexus-nf.db"))
    with sqlite3.connect(copia) as conexao:
        assert conexao.execute("select x from teste").fetchone() == (42,)


def test_docs_mostra_o_formato_real_do_erro_422(cliente_anonimo):
    esquemas = cliente_anonimo.get("/openapi.json").json()["components"]["schemas"]
    assert set(esquemas["HTTPValidationError"]["properties"]) == {"mensagem", "campo", "detalhes"}
    assert "ValidationError" not in esquemas
