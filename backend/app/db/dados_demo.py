"""Dados demonstrativos: os mesmos cadastros iniciais do frontend (``src/mocks``).

Só são inseridos quando a tabela está vazia, então rodar de novo não duplica nada.
CNPJs ficam propositalmente vazios: nenhum CNPJ fictício é associado a empresas reais.

Executar manualmente (na pasta backend):
    .venv\\Scripts\\python.exe -m app.db.dados_demo
"""

import logging
from functools import lru_cache

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.core.config import obter_configuracoes
from app.core.seguranca import gerar_hash_senha, validar_forca_senha
from app.db.documentos_demo import eventos_dos_documentos_demo, gerar_documentos_demo
from app.modelos import Documento, Filial, Fornecedor, Usuario
from app.modelos.comum import agora

aviso = logging.getLogger("nexus_nf")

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


# Usuários fictícios, SÓ para demonstração (domínio .local não existe na internet).
# Em uso real: DADOS_DEMONSTRATIVOS=false e o primeiro administrador vem de ADMIN_EMAIL/ADMIN_SENHA.
SENHA_DEMO_ADMINISTRADOR = "nexus-admin-2026"
SENHA_DEMO_ADMINISTRATIVO = "nexus-2026"
USUARIOS_DEMO = [
    {
        "id": "usr-admin",
        "nome": "Administrador NEXUS",
        "email": "admin@nexus-nf.local",
        "cargo": "Administrador do sistema",
        "perfil": "administrador",
        "senha": SENHA_DEMO_ADMINISTRADOR,
    },
    {
        "id": "usr-demo",
        "nome": "Mariana Costa",
        "email": "mariana.costa@nexus-nf.local",
        "cargo": "Auxiliar Administrativo",
        "perfil": "administrativo",
        "senha": SENHA_DEMO_ADMINISTRATIVO,
    },
]


def _vazia(sessao: Session, modelo) -> bool:
    return sessao.scalar(select(func.count()).select_from(modelo)) == 0


@lru_cache
def _hash_demo(senha: str) -> str:
    # O scrypt é lento de propósito; as senhas de demonstração são calculadas uma vez só.
    return gerar_hash_senha(senha)


def _novo_usuario(dados: dict, *, deve_trocar_senha: bool) -> Usuario:
    senha_hash = _hash_demo(dados["senha"]) if dados in USUARIOS_DEMO else gerar_hash_senha(dados["senha"])
    return Usuario(
        **{k: v for k, v in dados.items() if k != "senha"},
        senha_hash=senha_hash,
        ativo=True,
        deve_trocar_senha=deve_trocar_senha,
        tentativas_falhas=0,
    )


def criar_primeiro_administrador(sessao: Session) -> bool:
    """Sem dados demonstrativos: cria o administrador definido em ADMIN_EMAIL/ADMIN_SENHA (se ainda não há usuários)."""
    config = obter_configuracoes()
    if not _vazia(sessao, Usuario):
        return False
    if not (config.admin_email and config.admin_senha):
        aviso.warning("Nenhum usuário cadastrado: crie a conta do administrador na tela de login (primeiro acesso).")
        return False
    validar_forca_senha(config.admin_senha, campo="ADMIN_SENHA")
    dados = {
        "nome": "Administrador",
        "email": config.admin_email.strip().lower(),
        "cargo": None,
        "perfil": "administrador",
        "senha": config.admin_senha,
    }
    sessao.add(_novo_usuario(dados, deve_trocar_senha=True))
    sessao.commit()
    return True


def inserir_dados_demonstrativos(sessao: Session, *, com_documentos: bool = True) -> dict[str, int]:
    """Insere os dados iniciais nas tabelas vazias. Devolve quantos registros entraram."""
    inseridos = {"usuarios": 0, "filiais": 0, "fornecedores": 0, "documentos": 0}
    if _vazia(sessao, Usuario):
        sessao.add_all(_novo_usuario(dados, deve_trocar_senha=False) for dados in USUARIOS_DEMO)
        inseridos["usuarios"] = len(USUARIOS_DEMO)
    if _vazia(sessao, Filial):
        sessao.add_all(Filial(**dados, cnpj=None, ativa=True) for dados in FILIAIS_DEMO)
        inseridos["filiais"] = len(FILIAIS_DEMO)
    if _vazia(sessao, Fornecedor):
        sessao.add_all(Fornecedor(**dados, cnpj=None, ativo=True) for dados in FORNECEDORES_DEMO)
        inseridos["fornecedores"] = len(FORNECEDORES_DEMO)
    if com_documentos and _vazia(sessao, Documento):
        momento = agora()
        documentos = gerar_documentos_demo(momento, obter_configuracoes().fuso)
        sessao.add_all(documentos)
        sessao.flush()
        sessao.add_all(eventos_dos_documentos_demo(documentos, momento))
        inseridos["documentos"] = len(documentos)
    sessao.commit()
    return inseridos


if __name__ == "__main__":
    from app.db.migracoes import aplicar_migracoes
    from app.db.sessao import SessaoLocal, engine

    aplicar_migracoes(engine)
    with SessaoLocal() as sessao:
        print("Registros inseridos:", inserir_dados_demonstrativos(sessao))
