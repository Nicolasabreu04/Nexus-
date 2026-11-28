"""Nomes de meses em português e textos de vencimento (iguais aos do frontend).

Sem depender do "locale" do sistema operacional, que muda de servidor para servidor.
"""

from datetime import date

MESES = (
    "janeiro", "fevereiro", "março", "abril", "maio", "junho",
    "julho", "agosto", "setembro", "outubro", "novembro", "dezembro",
)  # fmt: skip


def rotulo_mes(data: date) -> str:
    """date(2026, 11, 1) → 'Nov'"""
    return MESES[data.month - 1][:3].capitalize()


def mes_por_extenso(data: date) -> str:
    """date(2026, 11, 1) → 'novembro de 2026'"""
    return f"{MESES[data.month - 1]} de {data.year}"


def descrever_vencimento(vencimento: date, hoje: date) -> str:
    """Mesmo texto de ``descreverVencimento`` (src/utils/formatters.js)."""
    dias = (vencimento - hoje).days
    if dias < 0:
        return f"Venceu há {-dias} {'dia' if dias == -1 else 'dias'}"
    if dias == 0:
        return "Vence hoje"
    if dias == 1:
        return "Vence amanhã"
    return f"Vence em {dias} dias"


def inicio_do_mes_anterior(data: date) -> date:
    return date(data.year - 1, 12, 1) if data.month == 1 else date(data.year, data.month - 1, 1)


def mesmo_dia_no_mes_anterior(data: date) -> date:
    """31/03 → 28/02 (ou 29/02): o último dia existente, se o mês anterior for mais curto."""
    inicio = inicio_do_mes_anterior(data)
    for dia in range(data.day, 0, -1):
        try:
            return inicio.replace(day=dia)
        except ValueError:
            continue
    return inicio


def meses_atras(data: date, quantidade: int) -> date:
    """Primeiro dia do mês, `quantidade` meses antes de `data`."""
    indice = data.year * 12 + (data.month - 1) - quantidade
    return date(indice // 12, indice % 12 + 1, 1)
