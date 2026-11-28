"""Histórico de processamento (trilha de auditoria).

Os eventos são gravados pelo próprio sistema a cada operação; não existe "editar histórico".
"""

from datetime import datetime

from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session

from app.core.config import obter_configuracoes
from app.esquemas.documentos import EventoSaida, PaginaHistorico, ResumoHistorico
from app.modelos import Documento, Evento
from app.modelos.comum import agora
from app.regras.periodos import intervalo_do_periodo
from app.servicos.paginacao import paginar


def nome_do_documento(documento: Documento) -> str:
    return documento.nome_final or documento.arquivo_nome_original or f"NF {documento.numero_nf}"


def gravar_evento(
    sessao: Session,
    documento: Documento,
    *,
    operacao: str,
    resultado: str,
    detalhe: str,
    responsavel: str,
    ocorrido_em: datetime | None = None,
) -> Evento:
    """Acrescenta um evento com a fotografia do documento (não faz commit)."""
    evento = Evento(
        documento_id=documento.id,
        ocorrido_em=ocorrido_em or agora(),
        operacao=operacao,
        resultado=resultado,
        detalhe=detalhe[:300],
        responsavel=responsavel,
        numero_nf=documento.numero_nf,
        nome_documento=nome_do_documento(documento),
        filial=documento.filial,
        departamento=documento.departamento,
        fornecedor=documento.fornecedor,
    )
    sessao.add(evento)
    return evento


def listar_eventos_do_documento(sessao: Session, documento_id: str) -> list[EventoSaida]:
    """Linha do tempo do documento, em ordem cronológica."""
    eventos = sessao.scalars(
        select(Evento).where(Evento.documento_id == documento_id).order_by(Evento.ocorrido_em, Evento.id)
    )
    return [EventoSaida.model_validate(e) for e in eventos]


def listar_eventos(
    sessao: Session,
    *,
    q: str = "",
    periodo: str = "30d",
    de=None,
    ate=None,
    filial: str = "",
    departamento: str = "",
    operacao: str = "",
    resultado: str = "",
    pagina: int = 1,
    por_pagina: int = 50,
) -> PaginaHistorico:
    """Eventos filtrados, do mais recente ao mais antigo, com o resumo do topo da página."""
    condicoes = []
    if termo := q.strip():
        padrao = f"%{termo}%"
        colunas = (Evento.numero_nf, Evento.nome_documento, Evento.fornecedor, Evento.responsavel, Evento.detalhe)
        condicoes.append(or_(*(coluna.ilike(padrao) for coluna in colunas)))
    for coluna, valor in (
        (Evento.filial, filial),
        (Evento.departamento, departamento),
        (Evento.operacao, operacao),
        (Evento.resultado, resultado),
    ):
        if valor:
            condicoes.append(coluna == valor)
    intervalo = intervalo_do_periodo(periodo, de, ate, agora(), obter_configuracoes().fuso)
    if intervalo:
        inicio, fim = intervalo
        if inicio:
            condicoes.append(Evento.ocorrido_em >= inicio)
        if fim:
            condicoes.append(Evento.ocorrido_em <= fim)

    consulta = select(Evento).where(*condicoes).order_by(Evento.ocorrido_em.desc(), Evento.id.desc())
    resultado_paginado = paginar(sessao, consulta, pagina, por_pagina, EventoSaida.model_validate)

    contagem = select(
        func.count(),
        func.count().filter(Evento.operacao == "classificacao"),
        func.count().filter(Evento.resultado == "pendente"),
        func.count().filter(Evento.resultado == "falha"),
    ).where(*condicoes)
    total, classificacoes, aguardando, inconsistencias = sessao.execute(contagem).one()
    return PaginaHistorico(
        **resultado_paginado.model_dump(),
        resumo=ResumoHistorico(
            total=total, classificacoes=classificacoes, aguardando=aguardando, inconsistencias=inconsistencias
        ),
    )
