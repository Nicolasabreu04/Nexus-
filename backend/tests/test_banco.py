from alembic.autogenerate import compare_metadata
from alembic.migration import MigrationContext

from app.db.dados_demo import inserir_dados_demonstrativos
from app.db.sessao import Base, engine


def test_migracoes_e_modelos_estao_sincronizados():
    """Se alguém mudar um modelo e esquecer de criar a migração, este teste falha."""
    with engine.connect() as conexao:
        diferencas = compare_metadata(MigrationContext.configure(conexao), Base.metadata)
    assert diferencas == []


def test_dados_demonstrativos_nao_duplicam(sessao):
    assert inserir_dados_demonstrativos(sessao) == {"usuarios": 0, "filiais": 0, "fornecedores": 0, "documentos": 0}
