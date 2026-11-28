"""Períodos dos filtros e situação do vencimento (iguais a ``src/utils/periodos.js`` e ``vencimento.js``).

"Hoje", "este mês" e "últimos 7 dias" dependem do fuso horário da empresa
(configuração FUSO_HORARIO), e não do relógio do servidor, que pode estar em UTC.
"""

from datetime import date, datetime, time, timedelta
from typing import Literal
from zoneinfo import ZoneInfo

Periodo = Literal["tudo", "7d", "30d", "mes", "90d", "personalizado"]
SituacaoVencimento = Literal["vencido", "proximo", "futuro"]

JANELA_VENCIMENTO_DIAS = 7
_DIAS = {"7d": 7, "30d": 30, "90d": 90}


def intervalo_do_periodo(
    periodo: Periodo, de: date | None, ate: date | None, agora: datetime, fuso: ZoneInfo
) -> tuple[datetime | None, datetime | None] | None:
    """Converte o período em (início, fim), com horário no fuso da empresa. None = sem restrição."""
    hoje = agora.astimezone(fuso).date()

    def inicio_do_dia(d: date) -> datetime:
        return datetime.combine(d, time.min, fuso)

    def fim_do_dia(d: date) -> datetime:
        return datetime.combine(d, time.max, fuso)

    if periodo in _DIAS:
        return inicio_do_dia(hoje - timedelta(days=_DIAS[periodo] - 1)), fim_do_dia(hoje)
    if periodo == "mes":
        return inicio_do_dia(hoje.replace(day=1)), fim_do_dia(hoje)
    if periodo == "personalizado" and (de or ate):
        return (inicio_do_dia(de) if de else None), (fim_do_dia(ate) if ate else None)
    return None


def situacao_vencimento(vencimento: date | None, hoje: date) -> SituacaoVencimento | None:
    if vencimento is None:
        return None
    dias = (vencimento - hoje).days
    if dias < 0:
        return "vencido"
    return "proximo" if dias <= JANELA_VENCIMENTO_DIAS else "futuro"
