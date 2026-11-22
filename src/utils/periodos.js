import { endOfDay, parseISO, startOfDay, startOfMonth, subDays } from 'date-fns'

/** Períodos pré-definidos dos filtros de data (Documentos e Histórico). */
export const PERIODOS = [
  { valor: 'tudo', rotulo: 'Todo o período' },
  { valor: '7d', rotulo: 'Últimos 7 dias' },
  { valor: '30d', rotulo: 'Últimos 30 dias' },
  { valor: 'mes', rotulo: 'Este mês' },
  { valor: '90d', rotulo: 'Últimos 90 dias' },
  { valor: 'personalizado', rotulo: 'Personalizado…' },
]

const DIAS = { '7d': 7, '30d': 30, '90d': 90 }
const DATA_ISO = /^\d{4}-\d{2}-\d{2}$/

/**
 * Converte o período escolhido em um intervalo { inicio, fim } (qualquer um pode ser null).
 * Retorna null quando não há restrição de data.
 *
 * @param {string} periodo   Valor de PERIODOS.
 * @param {string} de        'AAAA-MM-DD' (só no período personalizado)
 * @param {string} ate       'AAAA-MM-DD' (só no período personalizado)
 */
export function intervaloDoPeriodo(periodo, de, ate, agora = new Date()) {
  if (DIAS[periodo]) return { inicio: startOfDay(subDays(agora, DIAS[periodo] - 1)), fim: endOfDay(agora) }
  if (periodo === 'mes') return { inicio: startOfMonth(agora), fim: endOfDay(agora) }
  if (periodo === 'personalizado') {
    const inicio = DATA_ISO.test(de ?? '') ? startOfDay(parseISO(de)) : null
    const fim = DATA_ISO.test(ate ?? '') ? endOfDay(parseISO(ate)) : null
    return inicio || fim ? { inicio, fim } : null
  }
  return null
}

/** Verifica se uma data ISO está dentro do intervalo (limites abertos quando null). */
export function dentroDoIntervalo(valorIso, intervalo) {
  if (!intervalo) return true
  if (!valorIso) return false
  const data = parseISO(valorIso)
  return (!intervalo.inicio || data >= intervalo.inicio) && (!intervalo.fim || data <= intervalo.fim)
}
