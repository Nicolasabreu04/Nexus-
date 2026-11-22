import { mascararCnpj } from '../masks.js'
import { validarCnpj } from '../validators.js'

/**
 * Chave de acesso da NF-e (44 posições), impressa no DANFE e presente no XML.
 *
 *   cUF(2) AAMM(4) CNPJ(14) modelo(2) série(3) número(9) tpEmis(1) código(8) DV(1)
 *
 * O CNPJ pode ser alfanumérico (a partir de julho/2026); por isso cada caractere
 * vale (código ASCII − 48) no cálculo do dígito verificador, como no CNPJ.
 */

const FORMATO = /^\d{6}[0-9A-Z]{12}\d{2}\d{2}\d{3}\d{9}\d{1}\d{8}\d{1}$/
const MODELOS = new Set(['55', '57', '65', '66', '67'])
const UFS = new Set([11, 12, 13, 14, 15, 16, 17, 21, 22, 23, 24, 25, 26, 27, 28, 29, 31, 32, 33, 35, 41, 42, 43, 50, 51, 52, 53])

function calcularDigito(base) {
  let peso = 2
  let soma = 0
  for (let i = base.length - 1; i >= 0; i--) {
    soma += (base.charCodeAt(i) - 48) * peso
    peso = peso === 9 ? 2 : peso + 1
  }
  const resto = soma % 11
  return resto < 2 ? 0 : 11 - resto
}

export function validarChaveAcesso(chave = '') {
  if (!FORMATO.test(chave)) return false
  if (!UFS.has(Number(chave.slice(0, 2)))) return false
  const mes = Number(chave.slice(4, 6))
  if (mes < 1 || mes > 12) return false
  if (!MODELOS.has(chave.slice(20, 22))) return false
  if (!validarCnpj(chave.slice(6, 20))) return false
  return calcularDigito(chave.slice(0, 43)) === Number(chave[43])
}

/** Extrai as informações embutidas na chave (já validada). */
export function decomporChaveAcesso(chave) {
  return {
    cnpjEmitente: mascararCnpj(chave.slice(6, 20)),
    modelo: chave.slice(20, 22),
    serie: String(Number(chave.slice(22, 25))),
    numeroNf: String(Number(chave.slice(25, 34))),
  }
}

/**
 * Procura uma chave de acesso válida em um texto livre (ex.: texto extraído do PDF).
 * No DANFE a chave aparece em grupos de 4 ("3526 1111 2223 …"); espaços e pontos são ignorados.
 */
export function encontrarChaveAcesso(texto = '') {
  const compacto = texto.toUpperCase().replace(/[\s.]/g, '')
  for (let i = 0; i + 44 <= compacto.length; i++) {
    // Atalho: as 6 primeiras posições (UF + AAMM) são sempre dígitos.
    if (!/^\d{6}$/.test(compacto.slice(i, i + 6))) continue
    const candidata = compacto.slice(i, i + 44)
    if (validarChaveAcesso(candidata)) return candidata
  }
  return null
}

/** '3526…' → '3526 1111 2223 …' (exibição) */
export const formatarChaveAcesso = (chave) => chave.replace(/(.{4})(?=.)/g, '$1 ')
