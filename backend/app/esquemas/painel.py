"""Visão Geral (painel) e notificações."""

from datetime import datetime
from typing import Literal

from app.esquemas.comum import ModeloApi
from app.esquemas.documentos import DocumentoSaida


class Indicador(ModeloApi):
    valor: int
    anterior: int | None  # valor no período de comparação
    variacao: float | None  # % em relação ao período anterior (None se o anterior for zero)
    comparacao: str  # ex.: "mesmo período do mês anterior"


class Indicadores(ModeloApi):
    recebidas: Indicador
    processadas: Indicador
    pendentes: Indicador
    vencimento_proximo: Indicador


class Mes(ModeloApi):
    chave: str  # 2026-11
    rotulo: str  # Nov
    mes_completo: str  # novembro de 2026
    recebidas: int
    processadas: int
    parcial: bool  # mês atual, ainda em andamento


class ItemDepartamento(ModeloApi):
    sigla: str
    nome: str
    quantidade: int
    percentual: float


class DistribuicaoDepartamentos(ModeloApi):
    total: int
    itens: list[ItemDepartamento]


class Pendencia(ModeloApi):
    total: int
    itens: list[DocumentoSaida]  # os primeiros, para a prévia no painel


class Pendencias(ModeloApi):
    aguardando_conferencia: Pendencia
    informacoes_incompletas: Pendencia
    vencimento_proximo: Pendencia


class ResumoPainel(ModeloApi):
    gerado_em: datetime
    indicadores: Indicadores
    processamento_mensal: list[Mes]
    distribuicao_departamentos: DistribuicaoDepartamentos
    atividades_recentes: list[DocumentoSaida]
    pendencias: Pendencias


class Notificacao(ModeloApi):
    id: str
    tipo: Literal["conferencia", "incompleta", "vencimento"]
    titulo: str
    descricao: str
    criada_em: datetime
    link: str  # caminho da tela do frontend (ex.: /documentos?doc=doc-0123)
    lida: bool


class ListaNotificacoes(ModeloApi):
    nao_lidas: int
    itens: list[Notificacao]


class MarcarLidas(ModeloApi):
    ids: list[str]
