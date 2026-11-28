"""Visão Geral (painel) e notificações."""

from fastapi import APIRouter

from app.api.dependencias import SessaoDb, UsuarioAtual
from app.esquemas.painel import ListaNotificacoes, MarcarLidas, ResumoPainel
from app.servicos import notificacoes, painel

router = APIRouter(tags=["Visão Geral"])


@router.get("/dashboard/resumo", summary="Indicadores, gráfico mensal, departamentos e pendências")
def resumo(sessao: SessaoDb) -> ResumoPainel:
    """Calculado na hora a partir dos documentos: ao registrar uma nota, o painel já reflete a mudança."""
    return painel.obter_resumo(sessao)


@router.get("/notificacoes", summary="Notificações do usuário logado (lidas e não lidas)")
def listar(sessao: SessaoDb, usuario: UsuarioAtual) -> ListaNotificacoes:
    return notificacoes.listar_notificacoes(sessao, usuario)


@router.post("/notificacoes/lidas", summary="Marca notificações como lidas")
def marcar_lidas(dados: MarcarLidas, sessao: SessaoDb, usuario: UsuarioAtual) -> ListaNotificacoes:
    return notificacoes.marcar_como_lidas(sessao, usuario, dados.ids)


@router.post("/notificacoes/lidas/todas", summary="Marca todas as notificações atuais como lidas")
def marcar_todas(sessao: SessaoDb, usuario: UsuarioAtual) -> ListaNotificacoes:
    return notificacoes.marcar_como_lidas(sessao, usuario)
