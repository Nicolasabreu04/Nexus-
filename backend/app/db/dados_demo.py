"""Dados demonstrativos: os mesmos cadastros iniciais do frontend (``src/mocks``).

Só são inseridos quando a tabela está vazia, então rodar de novo não duplica nada.
CNPJs ficam propositalmente vazios: nenhum CNPJ fictício é associado a empresas reais.

Executar manualmente (na pasta backend):
    .venv\\Scripts\\python.exe -m app.db.dados_demo
"""

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.modelos import Filial, Fornecedor

# Filiais informadas para o projeto. As demais (26 no total) serão cadastradas pela tela ou pela API.
FILIAIS_DEMO = [
    {"id": "fil-ssa", "sigla": "SSA", "nome": "Salvador", "cidade": "Salvador", "uf": "BA"},
    {"id": "fil-mao", "sigla": "MAO", "nome": "Manaus", "cidade": "Manaus", "uf": "AM"},
    {"id": "fil-rec", "sigla": "REC", "nome": "Recife", "cidade": "Recife", "uf": "PE"},
    {"id": "fil-sede", "sigla": "SEDE", "nome": "Sede Administrativa Recife", "cidade": "Recife", "uf": "PE"},
    {"id": "fil-hq2", "sigla": "HQ2", "nome": "Sede Administrativa São Paulo", "cidade": "São Paulo", "uf": "SP"},
]

# FRAPORT e ENEL são os exemplos do projeto; os demais são genéricos, só para dar volume.
FORNECEDORES_DEMO = [
    {"id": "for-fraport", "nome": "Fraport", "nome_padronizado": "FRAPORT"},
    {"id": "for-enel", "nome": "Enel", "nome_padronizado": "ENEL"},
    {"id": "for-manut", "nome": "Manutenção Predial (demonstrativo)", "nome_padronizado": "MANUTPREDIAL"},
    {"id": "for-limpeza", "nome": "Limpeza e Conservação (demonstrativo)", "nome_padronizado": "LIMPEZACONS"},
    {"id": "for-papelaria", "nome": "Papelaria (demonstrativo)", "nome_padronizado": "PAPELARIA"},
    {"id": "for-telecom", "nome": "Telecomunicações (demonstrativo)", "nome_padronizado": "TELECOM"},
    {"id": "for-software", "nome": "Licenças de Software (demonstrativo)", "nome_padronizado": "SOFTWARE"},
]


def _vazia(sessao: Session, modelo) -> bool:
    return sessao.scalar(select(func.count()).select_from(modelo)) == 0


def inserir_dados_demonstrativos(sessao: Session) -> dict[str, int]:
    """Insere os cadastros iniciais nas tabelas vazias. Devolve quantos registros entraram."""
    inseridos = {"filiais": 0, "fornecedores": 0}
    if _vazia(sessao, Filial):
        sessao.add_all(Filial(**dados, cnpj=None, ativa=True) for dados in FILIAIS_DEMO)
        inseridos["filiais"] = len(FILIAIS_DEMO)
    if _vazia(sessao, Fornecedor):
        sessao.add_all(Fornecedor(**dados, cnpj=None, ativo=True) for dados in FORNECEDORES_DEMO)
        inseridos["fornecedores"] = len(FORNECEDORES_DEMO)
    sessao.commit()
    return inseridos


if __name__ == "__main__":
    from app.db.migracoes import aplicar_migracoes
    from app.db.sessao import SessaoLocal, engine

    aplicar_migracoes(engine)
    with SessaoLocal() as sessao:
        print("Registros inseridos:", inserir_dados_demonstrativos(sessao))
