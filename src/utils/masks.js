/** Mantém apenas dígitos: '12.345-6' → '123456' */
export const somenteDigitos = (valor = '') => valor.replace(/\D/g, '')

/**
 * Mantém apenas letras maiúsculas e dígitos — formato de armazenamento do CNPJ.
 * Compatível com o CNPJ alfanumérico (Receita Federal, a partir de julho/2026).
 */
export const normalizarCnpj = (valor = '') => valor.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 14)

/** '12ABC34501DE35' → '12.ABC.345/01DE-35' (aplicada progressivamente durante a digitação) */
export function mascararCnpj(valor = '') {
  const c = normalizarCnpj(valor)
  let resultado = c.slice(0, 2)
  if (c.length > 2) resultado += `.${c.slice(2, 5)}`
  if (c.length > 5) resultado += `.${c.slice(5, 8)}`
  if (c.length > 8) resultado += `/${c.slice(8, 12)}`
  if (c.length > 12) resultado += `-${c.slice(12, 14)}`
  return resultado
}

/** '30112026' → '30/11/2026' (aplicada progressivamente durante a digitação) */
export function mascararData(valor = '') {
  const d = somenteDigitos(valor).slice(0, 8)
  let resultado = d.slice(0, 2)
  if (d.length > 2) resultado += `/${d.slice(2, 4)}`
  if (d.length > 4) resultado += `/${d.slice(4, 8)}`
  return resultado
}
