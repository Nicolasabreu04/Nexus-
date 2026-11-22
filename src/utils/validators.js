import { normalizarCnpj } from './masks.js'

/**
 * Valida CNPJ numérico e alfanumérico (Receita Federal, a partir de julho/2026).
 * As 12 primeiras posições podem conter letras; os 2 dígitos verificadores são numéricos.
 * Cada caractere vale (código ASCII − 48): '0'..'9' → 0..9, 'A' → 17, 'B' → 18…
 */
export function validarCnpj(valor) {
  const cnpj = normalizarCnpj(valor)
  if (!/^[A-Z0-9]{12}\d{2}$/.test(cnpj)) return false
  if (/^(\d)\1{13}$/.test(cnpj)) return false

  const calcularDigito = (base) => {
    const pesos = base.length === 12 ? [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2] : [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]
    const soma = [...base].reduce((total, caractere, i) => total + (caractere.charCodeAt(0) - 48) * pesos[i], 0)
    const resto = soma % 11
    return resto < 2 ? 0 : 11 - resto
  }

  const base = cnpj.slice(0, 12)
  const primeiro = calcularDigito(base)
  const segundo = calcularDigito(base + primeiro)
  return cnpj.slice(12) === `${primeiro}${segundo}`
}
