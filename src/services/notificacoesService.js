import { addDays, differenceInCalendarDays, max, parseISO, setHours, startOfDay } from 'date-fns'
import { descreverVencimento } from '../utils/formatters.js'
import { lerDocumentosDb } from './api/colecoes.js'
import { simularLatencia } from './api/mockDb.js'

/**
 * Notificações calculadas a partir da situação dos documentos.
 * Modo servidor: GET /notificacoes, com a leitura guardada por usuário (ver hooks/useNotificacoes.js).
 *
 * O id de cada notificação descreve a situação (ex.: quantidade de notas aguardando):
 * se a situação muda, surge uma notificação nova — e ela volta a aparecer como não lida.
 */

/** Antecedência, em dias, para avisar sobre um vencimento. */
const DIAS_AVISO_VENCIMENTO = 3
const LIMITE = 20

export async function listarNotificacoes(agora = new Date()) {
  await simularLatencia(150)
  const documentos = lerDocumentosDb()
  const notificacoes = []

  const aguardando = documentos
    .filter((d) => d.status === 'pendente' || d.status === 'em_conferencia')
    .sort((a, b) => a.recebidoEm.localeCompare(b.recebidoEm))
  if (aguardando.length) {
    const [maisAntiga] = aguardando
    const maisRecente = aguardando.at(-1)
    notificacoes.push({
      id: `conferencia-${aguardando.length}-${maisRecente.id}`,
      tipo: 'conferencia',
      titulo: `${aguardando.length} ${aguardando.length === 1 ? 'nota aguardando' : 'notas aguardando'} conferência`,
      descricao: `Mais antiga: NF ${maisAntiga.numeroNf} · ${maisAntiga.fornecedor} · ${maisAntiga.filial}`,
      criadaEm: maisRecente.recebidoEm,
      link: '/documentos?status=pendente,em_conferencia&ordem=antigos',
    })
  }

  for (const d of documentos.filter((doc) => doc.status === 'inconsistente')) {
    notificacoes.push({
      id: `inconsistente-${d.id}`,
      tipo: 'incompleta',
      titulo: 'Informações incompletas',
      descricao: `NF ${d.numeroNf} · ${d.observacao ?? 'dados inconsistentes'} · ${d.filial}`,
      criadaEm: d.recebidoEm,
      link: `/documentos?doc=${d.id}`,
    })
  }

  for (const d of documentos) {
    if (!d.vencimento) continue
    const dias = differenceInCalendarDays(parseISO(d.vencimento), agora)
    if (dias < 0 || dias > DIAS_AVISO_VENCIMENTO) continue
    // Considera o aviso "criado" no início da janela de antecedência (às 8h), nunca antes do recebimento.
    const inicioAviso = setHours(startOfDay(addDays(parseISO(d.vencimento), -DIAS_AVISO_VENCIMENTO)), 8)
    notificacoes.push({
      id: `vencimento-${d.id}-${d.vencimento}`,
      tipo: 'vencimento',
      titulo: descreverVencimento(d.vencimento, agora),
      descricao: `NF ${d.numeroNf} · ${d.fornecedor} · ${d.filial}`,
      criadaEm: max([inicioAviso, parseISO(d.recebidoEm)]).toISOString(),
      link: `/documentos?doc=${d.id}`,
    })
  }

  return notificacoes.sort((a, b) => b.criadaEm.localeCompare(a.criadaEm)).slice(0, LIMITE)
}
