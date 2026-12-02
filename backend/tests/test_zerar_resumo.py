"""Comandos de manutenção: api:zerar (recomeçar do zero) e api:banco (resumo)."""

import sqlite3

import pytest

from app.core import config as modulo_config
from app.db import resumo, zerar


@pytest.fixture
def ambiente(tmp_path, monkeypatch):
    """Banco SQLite de verdade, arquivos, e-mails e backups numa pasta temporária."""
    banco = tmp_path / "dados" / "nexus-nf.db"
    banco.parent.mkdir()
    conexao = sqlite3.connect(banco)
    conexao.execute("create table t (x)")
    conexao.commit()
    conexao.close()  # "with sqlite3.connect" não fecha a conexão e deixaria o arquivo travado
    (banco.parent / "outro-arquivo.txt").write_text("não pode ser apagado")
    arquivos = tmp_path / "armazenamento" / "DOCUMENTOS" / "ADM" / "TSA"
    arquivos.mkdir(parents=True)
    (arquivos / "nota.xml").write_text("<NFe/>")
    (tmp_path / "emails").mkdir()

    configuracoes = modulo_config.obter_configuracoes()
    monkeypatch.setattr(configuracoes, "database_url", f"sqlite:///{banco.as_posix()}")
    monkeypatch.setattr(configuracoes, "pasta_arquivos", tmp_path / "armazenamento")
    monkeypatch.setattr(configuracoes, "pasta_emails", tmp_path / "emails")
    monkeypatch.setattr(configuracoes, "pasta_backups", tmp_path / "dados")  # backups ao lado do banco, de propósito
    return tmp_path, banco


def test_zerar_apaga_so_o_banco_os_arquivos_e_os_emails(ambiente, capsys):
    pasta, banco = ambiente
    zerar.zerar()
    assert not banco.exists()
    assert not (pasta / "armazenamento").exists()
    assert not (pasta / "emails").exists()
    # Nada além disso: a pasta do banco continua, com o outro arquivo e o backup feito antes de apagar.
    assert (pasta / "dados" / "outro-arquivo.txt").exists()
    assert list((pasta / "dados").glob("nexus-nf_backup_*.zip"))
    assert "Pronto" in capsys.readouterr().out


def test_resumo_mostra_o_que_esta_no_banco(cliente, capsys):
    resumo.mostrar()
    saida = capsys.readouterr().out
    assert "Totais" in saida and "Documentos (notas)" in saida
    assert "admin@nexus-nf.local" in saida  # usuários de exemplo dos testes
