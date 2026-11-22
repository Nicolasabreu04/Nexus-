import { format, isValid, parse, parseISO } from 'date-fns'

const FORMATO_BR = /^\d{2}\/\d{2}\/\d{4}$/

/**
 * '30/11/2026' → '2026-11-30'. Retorna null para datas incompletas ou inexistentes
 * (ex.: 31/02/2026) e para anos fora de 2000–2099.
 */
export function brParaIso(texto) {
  if (!FORMATO_BR.test(texto ?? '')) return null
  const data = parse(texto, 'dd/MM/yyyy', new Date())
  if (!isValid(data) || format(data, 'dd/MM/yyyy') !== texto) return null
  const ano = data.getFullYear()
  if (ano < 2000 || ano > 2099) return null
  return format(data, 'yyyy-MM-dd')
}

/** '2026-11-30' → '30/11/2026' */
export const isoParaBr = (iso) => (iso ? format(parseISO(iso), 'dd/MM/yyyy') : '')

export const dataBrValida = (texto) => brParaIso(texto) !== null
