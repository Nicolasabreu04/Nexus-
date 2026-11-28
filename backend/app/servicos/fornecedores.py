"""Fornecedores: mesmas regras de ``src/services/fornecedoresService.js``.

- nome padronizado único e CNPJ único (quando informado);
- o nome padronizado não muda se já houver documentos (ele está no nome dos arquivos);
- fornecedores não são excluídos, apenas desativados.
"""

from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.erros import ConflitoDeDados, ErroDeNegocio, NaoEncontrado
from app.esquemas.cadastros import FornecedorEntrada, FornecedorSaida
from app.esquemas.comum import ModeloApi
from app.modelos import Documento, Fornecedor
from app.servicos.uso import Uso, UsoDetalhado, detalhar_uso, uso_do_cadastro, uso_por_valor


class FornecedorSemCadastro(ModeloApi):
    nome_padronizado: str
    total_documentos: int


def _saida(fornecedor: Fornecedor, uso: Uso) -> FornecedorSaida:
    return FornecedorSaida.model_validate(fornecedor).model_copy(update=uso.model_dump())


def _buscar(sessao: Session, id_fornecedor: str) -> Fornecedor:
    fornecedor = sessao.get(Fornecedor, id_fornecedor)
    if fornecedor is None:
        raise NaoEncontrado("Fornecedor não encontrado.")
    return fornecedor


def _garantir_unicidade(sessao: Session, dados: FornecedorEntrada, id_atual: str | None = None) -> None:
    outros = select(Fornecedor).where(Fornecedor.id != id_atual) if id_atual else select(Fornecedor)
    if mesmo_nome := sessao.scalar(outros.where(Fornecedor.nome_padronizado == dados.nome_padronizado)):
        raise ConflitoDeDados(
            f'O nome padronizado {dados.nome_padronizado} já pertence a "{mesmo_nome.nome}".',
            campo="nomePadronizado",
        )
    if dados.cnpj and (mesmo_cnpj := sessao.scalar(outros.where(Fornecedor.cnpj == dados.cnpj))):
        raise ConflitoDeDados(f'Este CNPJ já está cadastrado para "{mesmo_cnpj.nome}".', campo="cnpj")


def _salvar(sessao: Session, fornecedor: Fornecedor) -> None:
    try:
        sessao.commit()
    except IntegrityError as erro:
        sessao.rollback()
        raise ConflitoDeDados("Já existe um fornecedor com este nome padronizado ou CNPJ.") from erro
    sessao.refresh(fornecedor)


def listar_fornecedores(sessao: Session, somente_ativos: bool = False) -> list[FornecedorSaida]:
    consulta = select(Fornecedor).order_by(Fornecedor.nome)
    if somente_ativos:
        consulta = consulta.where(Fornecedor.ativo.is_(True))
    usos = uso_por_valor(sessao, "fornecedor")
    return [_saida(f, usos.get(f.nome_padronizado, Uso())) for f in sessao.scalars(consulta)]


def obter_fornecedor(sessao: Session, id_fornecedor: str) -> FornecedorSaida:
    fornecedor = _buscar(sessao, id_fornecedor)
    return _saida(fornecedor, uso_do_cadastro(sessao, "fornecedor", fornecedor.nome_padronizado))


def detalhar_uso_fornecedor(sessao: Session, id_fornecedor: str) -> UsoDetalhado:
    return detalhar_uso(sessao, "fornecedor", _buscar(sessao, id_fornecedor).nome_padronizado)


def listar_sem_cadastro(sessao: Session) -> list[FornecedorSemCadastro]:
    """Nomes que aparecem em documentos mas não têm cadastro (notas com fornecedor novo)."""
    cadastrados = select(Fornecedor.nome_padronizado)
    linhas = sessao.execute(
        select(Documento.fornecedor, func.count())
        .where(Documento.fornecedor.not_in(cadastrados))
        .group_by(Documento.fornecedor)
        .order_by(func.count().desc(), Documento.fornecedor)
    )
    return [FornecedorSemCadastro(nome_padronizado=nome, total_documentos=total) for nome, total in linhas]


def buscar_por_cnpj(sessao: Session, cnpj: str) -> Fornecedor | None:
    """Usado pela leitura automática (B5): o CNPJ do emitente identifica o fornecedor."""
    return sessao.scalar(select(Fornecedor).where(Fornecedor.cnpj == cnpj))


def criar_fornecedor(sessao: Session, dados: FornecedorEntrada) -> FornecedorSaida:
    _garantir_unicidade(sessao, dados)
    fornecedor = Fornecedor(**dados.model_dump(), ativo=True)
    sessao.add(fornecedor)
    _salvar(sessao, fornecedor)
    return _saida(fornecedor, Uso())


def atualizar_fornecedor(sessao: Session, id_fornecedor: str, dados: FornecedorEntrada) -> FornecedorSaida:
    fornecedor = _buscar(sessao, id_fornecedor)
    uso = uso_do_cadastro(sessao, "fornecedor", fornecedor.nome_padronizado)
    if dados.nome_padronizado != fornecedor.nome_padronizado and uso.total_documentos > 0:
        raise ErroDeNegocio(
            f"O nome padronizado não pode ser alterado: há {uso.total_documentos} documentos registrados "
            f"como {fornecedor.nome_padronizado}.",
            campo="nomePadronizado",
        )
    _garantir_unicidade(sessao, dados, id_fornecedor)
    for campo, valor in dados.model_dump().items():
        setattr(fornecedor, campo, valor)
    _salvar(sessao, fornecedor)
    return _saida(fornecedor, uso)


def alterar_status_fornecedor(sessao: Session, id_fornecedor: str, ativo: bool) -> FornecedorSaida:
    """Fornecedores inativos não são sugeridos na Nova Nota Fiscal."""
    fornecedor = _buscar(sessao, id_fornecedor)
    fornecedor.ativo = ativo
    _salvar(sessao, fornecedor)
    return _saida(fornecedor, uso_do_cadastro(sessao, "fornecedor", fornecedor.nome_padronizado))
