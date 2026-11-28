"""Filiais: mesmas regras de ``src/services/filiaisService.js``.

- sigla única e CNPJ único (quando informado);
- a sigla não muda se já houver documentos (ela está no nome dos arquivos e na pasta);
- filiais não são excluídas, apenas desativadas.
"""

from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.erros import ConflitoDeDados, ErroDeNegocio, NaoEncontrado
from app.esquemas.cadastros import FilialEntrada, FilialSaida
from app.modelos import Filial
from app.servicos.uso import Uso, UsoDetalhado, detalhar_uso, uso_do_cadastro, uso_por_valor


def _saida(filial: Filial, uso: Uso) -> FilialSaida:
    return FilialSaida.model_validate(filial).model_copy(update=uso.model_dump())


def _buscar(sessao: Session, id_filial: str) -> Filial:
    filial = sessao.get(Filial, id_filial)
    if filial is None:
        raise NaoEncontrado("Filial não encontrada.")
    return filial


def _garantir_unicidade(sessao: Session, dados: FilialEntrada, id_atual: str | None = None) -> None:
    outras = select(Filial).where(Filial.id != id_atual) if id_atual else select(Filial)
    if sessao.scalar(outras.where(Filial.sigla == dados.sigla)):
        raise ConflitoDeDados(f"Já existe uma filial com a sigla {dados.sigla}.", campo="sigla")
    if dados.cnpj and (mesmo_cnpj := sessao.scalar(outras.where(Filial.cnpj == dados.cnpj))):
        raise ConflitoDeDados(f"Este CNPJ já está cadastrado para a filial {mesmo_cnpj.sigla}.", campo="cnpj")


def _salvar(sessao: Session, filial: Filial) -> None:
    try:
        sessao.commit()
    except IntegrityError as erro:  # duas requisições ao mesmo tempo passaram pela verificação
        sessao.rollback()
        raise ConflitoDeDados("Já existe uma filial com esta sigla ou CNPJ.") from erro
    sessao.refresh(filial)


def listar_filiais(sessao: Session, somente_ativas: bool = False) -> list[FilialSaida]:
    consulta = select(Filial).order_by(Filial.sigla)
    if somente_ativas:
        consulta = consulta.where(Filial.ativa.is_(True))
    usos = uso_por_valor(sessao, "filial")
    return [_saida(f, usos.get(f.sigla, Uso())) for f in sessao.scalars(consulta)]


def obter_filial(sessao: Session, id_filial: str) -> FilialSaida:
    filial = _buscar(sessao, id_filial)
    return _saida(filial, uso_do_cadastro(sessao, "filial", filial.sigla))


def detalhar_uso_filial(sessao: Session, id_filial: str) -> UsoDetalhado:
    return detalhar_uso(sessao, "filial", _buscar(sessao, id_filial).sigla)


def criar_filial(sessao: Session, dados: FilialEntrada) -> FilialSaida:
    _garantir_unicidade(sessao, dados)
    filial = Filial(**dados.model_dump(), ativa=True)
    sessao.add(filial)
    _salvar(sessao, filial)
    return _saida(filial, Uso())


def atualizar_filial(sessao: Session, id_filial: str, dados: FilialEntrada) -> FilialSaida:
    filial = _buscar(sessao, id_filial)
    uso = uso_do_cadastro(sessao, "filial", filial.sigla)
    if dados.sigla != filial.sigla and uso.total_documentos > 0:
        raise ErroDeNegocio(
            f"A sigla não pode ser alterada: há {uso.total_documentos} documentos registrados com {filial.sigla}.",
            campo="sigla",
        )
    _garantir_unicidade(sessao, dados, id_filial)
    for campo, valor in dados.model_dump().items():
        setattr(filial, campo, valor)
    _salvar(sessao, filial)
    return _saida(filial, uso)


def alterar_status_filial(sessao: Session, id_filial: str, ativa: bool) -> FilialSaida:
    """Filiais inativas não aparecem na Nova Nota Fiscal, mas continuam nos documentos antigos."""
    filial = _buscar(sessao, id_filial)
    filial.ativa = ativa
    _salvar(sessao, filial)
    return _saida(filial, uso_do_cadastro(sessao, "filial", filial.sigla))
