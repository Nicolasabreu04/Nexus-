import { brParaIso, isoParaBr } from '../datas.js'

/** Maiúsculas e sem acentos — facilita a busca por rótulos ("Emissão" → "EMISSAO"). */
export const normalizarTexto = (texto = '') =>
  texto
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toUpperCase()

/** '2026-11-20T10:00:00-03:00' → '20/11/2026' (ou null se não for uma data válida). */
export function dataXmlParaBr(valor) {
  const iso = valor?.slice(0, 10)
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso ?? '')) return null
  const br = isoParaBr(iso)
  return brParaIso(br) ? br : null
}

/** Remove zeros à esquerda de números: '000123' → '123'. */
export const semZerosAEsquerda = (numero) => numero.replace(/^0+(?=\d)/, '')

/**
 * Código do meio de pagamento da NF-e (tag tPag) → forma de pagamento do sistema.
 * 15 = Boleto Bancário, 16 = Depósito Bancário (tabela da SEFAZ).
 */
export const PAGAMENTO_POR_TPAG = { 15: 'BB', 16: 'DB' }

const ROTULO_NUMERO = String.raw`\s*(?:N[º°O]?\.?\s*)?[:#-]?\s*`
const PADRAO_CONTRATO = new RegExp(String.raw`\b(?:CONTRATO|CTT)${ROTULO_NUMERO}(\d{3,12})\b`)
const PADRAO_ORDEM_COMPRA = new RegExp(
  String.raw`\b(?:ORDEM\s+DE\s+COMPRA|PEDIDO(?:\s+DE\s+COMPRA)?|O\.\s?C\.|OC)${ROTULO_NUMERO}(\d{3,12})\b`,
)

/**
 * Procura uma ordem de compra ou um contrato em texto livre
 * (informações complementares da nota, corpo do DANFE…).
 * Quando aparecem os dois, vale o que vier primeiro no texto.
 */
export function extrairReferencia(texto = '') {
  const normalizado = normalizarTexto(texto)
  const contrato = PADRAO_CONTRATO.exec(normalizado)
  const ordem = PADRAO_ORDEM_COMPRA.exec(normalizado)
  const encontrado = [
    contrato && { tipoReferencia: 'CTT', numeroReferencia: contrato[1], posicao: contrato.index },
    ordem && { tipoReferencia: 'OC', numeroReferencia: ordem[1], posicao: ordem.index },
  ]
    .filter(Boolean)
    .sort((a, b) => a.posicao - b.posicao)[0]
  if (!encontrado) return {}
  return { tipoReferencia: encontrado.tipoReferencia, numeroReferencia: encontrado.numeroReferencia }
}
