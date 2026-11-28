"""Notificações calculadas a partir da situação dos documentos (iguais a ``src/services/notificacoesService.js``).

- uma notificação agregada com as notas aguardando conferência;
- uma por nota com inconsistência;
- uma por nota que vence nos próximos 3 dias.

A leitura é guardada por usuário: o que a Mariana leu continua "não lido" para o administrador.
"""

from datetime import datetime, time, timedelta

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.config import obter_configuracoes
from app.esquemas.painel import ListaNotificacoes, Notificacao
from app.modelos import Documento, NotificacaoLida, Usuario
from app.modelos.comum import agora
from app.regras.calendario import descrever_vencimento

DIAS_AVISO_VENCIMENTO = 3
LIMITE = 20


def calcular_notificacoes(sessao: Session) -> list[dict]:
    fuso = obter_configuracoes().fuso
    hoje = agora().astimezone(fuso).date()
    notificacoes: list[dict] = []

    aguardando = sessao.scalars(
        select(Documento)
        .where(Documento.status.in_(("pendente", "em_conferencia")))
        .order_by(Documento.recebido_em, Documento.id)
    ).all()
    if aguardando:
        mais_antiga, mais_recente = aguardando[0], aguardando[-1]
        total = len(aguardando)
        antiga = f"NF {mais_antiga.numero_nf} · {mais_antiga.fornecedor} · {mais_antiga.filial}"
        notificacoes.append(
            {
                "id": f"conferencia-{total}-{mais_recente.id}",
                "tipo": "conferencia",
                "titulo": f"{total} {'nota aguardando' if total == 1 else 'notas aguardando'} conferência",
                "descricao": f"Mais antiga: {antiga}",
                "criada_em": mais_recente.recebido_em,
                "link": "/documentos?status=pendente,em_conferencia&ordem=antigos",
            }
        )

    for doc in sessao.scalars(select(Documento).where(Documento.status == "inconsistente")):
        notificacoes.append(
            {
                "id": f"inconsistente-{doc.id}",
                "tipo": "incompleta",
                "titulo": "Informações incompletas",
                "descricao": f"NF {doc.numero_nf} · {doc.observacao or 'dados inconsistentes'} · {doc.filial}",
                "criada_em": doc.recebido_em,
                "link": f"/documentos?doc={doc.id}",
            }
        )

    vencendo = sessao.scalars(
        select(Documento).where(Documento.vencimento.between(hoje, hoje + timedelta(days=DIAS_AVISO_VENCIMENTO)))
    )
    for doc in vencendo:
        # O aviso "nasce" às 8h do primeiro dia da janela de antecedência, nunca antes do recebimento.
        inicio_aviso = datetime.combine(doc.vencimento - timedelta(days=DIAS_AVISO_VENCIMENTO), time(8), fuso)
        notificacoes.append(
            {
                "id": f"vencimento-{doc.id}-{doc.vencimento.isoformat()}",
                "tipo": "vencimento",
                "titulo": descrever_vencimento(doc.vencimento, hoje),
                "descricao": f"NF {doc.numero_nf} · {doc.fornecedor} · {doc.filial}",
                "criada_em": max(inicio_aviso, doc.recebido_em),
                "link": f"/documentos?doc={doc.id}",
            }
        )

    notificacoes.sort(key=lambda n: n["criada_em"], reverse=True)
    return notificacoes[:LIMITE]


def _lidas(sessao: Session, usuario: Usuario) -> set[str]:
    return set(sessao.scalars(select(NotificacaoLida.notificacao_id).where(NotificacaoLida.usuario_id == usuario.id)))


def listar_notificacoes(sessao: Session, usuario: Usuario) -> ListaNotificacoes:
    lidas = _lidas(sessao, usuario)
    itens = [Notificacao(**n, lida=n["id"] in lidas) for n in calcular_notificacoes(sessao)]
    return ListaNotificacoes(nao_lidas=sum(not n.lida for n in itens), itens=itens)


def marcar_como_lidas(sessao: Session, usuario: Usuario, ids: list[str] | None = None) -> ListaNotificacoes:
    """Marca as notificações informadas (ou todas as atuais, se ``ids`` for None)."""
    atuais = {n["id"] for n in calcular_notificacoes(sessao)}
    alvo = atuais if ids is None else atuais & set(ids)  # ids que não existem mais são ignorados
    for notificacao_id in alvo - _lidas(sessao, usuario):
        sessao.add(NotificacaoLida(usuario_id=usuario.id, notificacao_id=notificacao_id))
    # Limpeza: leituras de notificações que já sumiram (a situação mudou) não servem mais.
    antigas = sessao.scalars(
        select(NotificacaoLida).where(
            NotificacaoLida.usuario_id == usuario.id, NotificacaoLida.notificacao_id.not_in(atuais)
        )
    )
    for leitura in antigas:
        sessao.delete(leitura)
    sessao.commit()
    return listar_notificacoes(sessao, usuario)
