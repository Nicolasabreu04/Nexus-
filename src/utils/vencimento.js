import { addDays, differenceInCalendarDays, parseISO } from 'date-fns'

/** Uma nota "vence em breve" quando o vencimento cai entre hoje e os próximos N dias. */
export const JANELA_VENCIMENTO_DIAS = 7

/**
 * Situação do vencimento em relação a hoje — mesma regra da Visão Geral e dos filtros.
 * @param {string|null} vencimentoIso  'AAAA-MM-DD'
 * @returns {'vencido'|'proximo'|'futuro'|null}
 */
export function situacaoVencimento(vencimentoIso, agora = new Date()) {
  if (!vencimentoIso) return null
  const dias = differenceInCalendarDays(parseISO(vencimentoIso), agora)
  if (dias < 0) return 'vencido'
  if (dias <= JANELA_VENCIMENTO_DIAS) return 'proximo'
  return 'futuro'
}

/** Último dia da janela de "vencimento próximo". */
export const fimDaJanelaDeVencimento = (agora = new Date()) => addDays(agora, JANELA_VENCIMENTO_DIAS)
