import { differenceInCalendarDays, format, formatDistanceToNow, parseISO } from 'date-fns'
import { ptBR } from 'date-fns/locale'

const paraData = (valor) => (typeof valor === 'string' ? parseISO(valor) : valor)

const numeroFormatter = new Intl.NumberFormat('pt-BR')
const variacaoFormatter = new Intl.NumberFormat('pt-BR', {
  maximumFractionDigits: 1,
  signDisplay: 'exceptZero',
})

/** 1284 → '1.284' */
export const formatarNumero = (valor) => numeroFormatter.format(valor)

/** 12.48 → '+12,5%' */
export const formatarVariacao = (valor) => `${variacaoFormatter.format(valor)}%`

/** '2026-11-30' ou Date → '30/11/2026' */
export const formatarData = (valor) => format(paraData(valor), 'dd/MM/yyyy')

/** ISO → '21/11/2026 14:32' */
export const formatarDataHora = (valor) => format(paraData(valor), 'dd/MM/yyyy HH:mm')

/** ISO → 'há 2 horas' */
export const formatarTempoRelativo = (valor) =>
  formatDistanceToNow(paraData(valor), { addSuffix: true, locale: ptBR })

/** '2026-11-23' → 'Vence em 2 dias' | 'Vence hoje' | 'Venceu há 1 dia' */
export function descreverVencimento(dataIso, hoje = new Date()) {
  const dias = differenceInCalendarDays(parseISO(dataIso), hoje)
  if (dias < 0) return `Venceu há ${-dias} ${-dias === 1 ? 'dia' : 'dias'}`
  if (dias === 0) return 'Vence hoje'
  if (dias === 1) return 'Vence amanhã'
  return `Vence em ${dias} dias`
}

/** 245760 → '240 KB' · 1468006 → '1,4 MB' */
export function formatarTamanho(bytes) {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`
  return `${(bytes / (1024 * 1024)).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} MB`
}

/** 'nov.' → 'Nov' */
export const capitalizar = (texto) => texto.charAt(0).toUpperCase() + texto.slice(1).replace('.', '')
