"""Visão Geral: indicadores, gráfico mensal, departamentos e pendências.

Mesmo cálculo de ``src/services/dashboardService.js``, feito no banco (COUNT), com
uma melhoria: os comparativos de "pendentes" e "vencimento próximo" não são mais
números de exemplo — a situação de 7 dias atrás é reconstruída pelas datas de
recebimento e de processamento dos documentos.
"""

from datetime import date, datetime, time, timedelta

from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session

from app.core.armazenamento import obter_armazenamento
from app.core.config import obter_configuracoes
from app.esquemas.painel import (
    DistribuicaoDepartamentos,
    Indicador,
    Indicadores,
    ItemDepartamento,
    Mes,
    Pendencia,
    Pendencias,
    ResumoPainel,
)
from app.modelos import Documento
from app.modelos.comum import agora
from app.regras.calendario import (
    inicio_do_mes_anterior,
    mes_por_extenso,
    meses_atras,
    mesmo_dia_no_mes_anterior,
    rotulo_mes,
)
from app.regras.dominio import DEPARTAMENTOS
from app.regras.periodos import JANELA_VENCIMENTO_DIAS
from app.servicos.documentos import documento_saida

AGUARDANDO = ("pendente", "em_conferencia")
MESES_NO_GRAFICO = 6
ITENS_POR_PENDENCIA = 3
ATIVIDADES_RECENTES = 8


def _variacao(atual: int, anterior: int | None) -> float | None:
    return round((atual - anterior) / anterior * 100, 1) if anterior else None


def _indicador(valor: int, anterior: int, comparacao: str) -> Indicador:
    return Indicador(valor=valor, anterior=anterior, variacao=_variacao(valor, anterior), comparacao=comparacao)


def _contar(sessao: Session, *condicoes) -> int:
    return sessao.scalar(select(func.count()).select_from(Documento).where(*condicoes)) or 0


def _entre(coluna, inicio: datetime, fim: datetime):
    return coluna.between(inicio, fim)


def _aguardando_em(momento: datetime):
    """Notas que estavam aguardando conferência naquele momento: já recebidas e ainda não processadas."""
    return (
        Documento.recebido_em <= momento,
        or_(Documento.processado_em.is_(None), Documento.processado_em > momento),
        Documento.status != "inconsistente",
    )


def _vencendo_em(hoje: date):
    return (Documento.vencimento.between(hoje, hoje + timedelta(days=JANELA_VENCIMENTO_DIAS)),)


def obter_resumo(sessao: Session) -> ResumoPainel:
    fuso = obter_configuracoes().fuso
    momento = agora()
    local = momento.astimezone(fuso)
    hoje = local.date()

    def inicio(d: date) -> datetime:
        return datetime.combine(d, time.min, fuso)

    def fim(d: date) -> datetime:
        return datetime.combine(d, time.max, fuso)

    # Mês atual até agora × mesmo intervalo do mês anterior (comparação justa no meio do mês).
    inicio_mes = inicio(hoje.replace(day=1))
    inicio_anterior = inicio(inicio_do_mes_anterior(hoje))
    ate_mesmo_dia = datetime.combine(mesmo_dia_no_mes_anterior(hoje), local.timetz())
    recebidas = _contar(sessao, _entre(Documento.recebido_em, inicio_mes, momento))
    processadas = _contar(sessao, _entre(Documento.processado_em, inicio_mes, momento))
    recebidas_antes = _contar(sessao, _entre(Documento.recebido_em, inicio_anterior, ate_mesmo_dia))
    processadas_antes = _contar(sessao, _entre(Documento.processado_em, inicio_anterior, ate_mesmo_dia))

    semana_passada = momento - timedelta(days=7)
    aguardando = _contar(sessao, Documento.status.in_(AGUARDANDO))
    aguardando_antes = _contar(sessao, *_aguardando_em(semana_passada))
    vencendo = _contar(sessao, *_vencendo_em(hoje))
    vencendo_antes = _contar(sessao, *_vencendo_em(hoje - timedelta(days=7)), Documento.recebido_em <= semana_passada)

    mes_anterior = "mesmo período do mês anterior"
    semana_anterior = "há 7 dias"
    indicadores = Indicadores(
        recebidas=_indicador(recebidas, recebidas_antes, mes_anterior),
        processadas=_indicador(processadas, processadas_antes, mes_anterior),
        pendentes=_indicador(aguardando, aguardando_antes, semana_anterior),
        vencimento_proximo=_indicador(vencendo, vencendo_antes, semana_anterior),
    )

    meses = []
    for atras in range(MESES_NO_GRAFICO - 1, -1, -1):
        primeiro = meses_atras(hoje, atras)
        ultimo = momento if atras == 0 else fim(meses_atras(hoje, atras - 1) - timedelta(days=1))
        meses.append(
            Mes(
                chave=primeiro.strftime("%Y-%m"),
                rotulo=rotulo_mes(primeiro),
                mes_completo=mes_por_extenso(primeiro),
                recebidas=_contar(sessao, _entre(Documento.recebido_em, inicio(primeiro), ultimo)),
                processadas=_contar(sessao, _entre(Documento.processado_em, inicio(primeiro), ultimo)),
                parcial=atras == 0,
            )
        )

    por_area = dict(sessao.execute(select(Documento.departamento, func.count()).group_by(Documento.departamento)).all())
    total = _contar(sessao)
    distribuicao = DistribuicaoDepartamentos(
        total=total,
        itens=[
            ItemDepartamento(
                sigla=sigla,
                nome=nome,
                quantidade=por_area.get(sigla, 0),
                percentual=round(por_area.get(sigla, 0) / total * 100, 1) if total else 0,
            )
            for sigla, nome in DEPARTAMENTOS.items()
        ],
    )

    armazenamento = obter_armazenamento()

    def pendencia(condicoes, ordem) -> Pendencia:
        itens = sessao.scalars(select(Documento).where(*condicoes).order_by(*ordem).limit(ITENS_POR_PENDENCIA))
        return Pendencia(total=_contar(sessao, *condicoes), itens=[documento_saida(d, armazenamento) for d in itens])

    ultima_atividade = func.coalesce(Documento.processado_em, Documento.recebido_em)
    recentes = sessao.scalars(
        select(Documento).order_by(ultima_atividade.desc(), Documento.id).limit(ATIVIDADES_RECENTES)
    )

    return ResumoPainel(
        gerado_em=momento,
        indicadores=indicadores,
        processamento_mensal=meses,
        distribuicao_departamentos=distribuicao,
        atividades_recentes=[documento_saida(d, armazenamento) for d in recentes],
        pendencias=Pendencias(
            aguardando_conferencia=pendencia((Documento.status.in_(AGUARDANDO),), (Documento.recebido_em.asc(),)),
            informacoes_incompletas=pendencia((Documento.status == "inconsistente",), (Documento.recebido_em.desc(),)),
            vencimento_proximo=pendencia(_vencendo_em(hoje), (Documento.vencimento.asc(), Documento.id)),
        ),
    )
