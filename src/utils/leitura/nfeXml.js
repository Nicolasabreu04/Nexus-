import { mascararCnpj, somenteDigitos } from '../masks.js'
import { validarCnpj } from '../validators.js'
import { validarChaveAcesso } from './chaveAcesso.js'
import { PAGAMENTO_POR_TPAG, dataXmlParaBr, extrairReferencia, semZerosAEsquerda } from './comum.js'

/**
 * Leitura do XML oficial da nota fiscal — dados estruturados, sem adivinhação.
 * Suporta NF-e/NFC-e (modelos 55/65), NF3e (energia elétrica, modelo 66)
 * e NFS-e no padrão nacional.
 */

/** Todos os elementos com o nome informado, em qualquer namespace. */
const elementos = (raiz, nome) => (raiz ? Array.from(raiz.getElementsByTagNameNS('*', nome)) : [])

/** Segue um caminho de tags: elemento(doc, 'emit', 'CNPJ') → primeiro <CNPJ> dentro do primeiro <emit>. */
function elemento(raiz, ...caminho) {
  let atual = raiz
  for (const nome of caminho) {
    atual = elementos(atual, nome)[0]
    if (!atual) return null
  }
  return atual
}

const texto = (raiz, ...caminho) => elemento(raiz, ...caminho)?.textContent.trim() || null

function identificarTipo(doc) {
  if (elemento(doc, 'infNFe')) return elemento(doc, 'ide', 'mod')?.textContent === '65' ? 'NFC-e' : 'NF-e'
  if (elemento(doc, 'infNF3e')) return 'NF3e'
  if (elemento(doc, 'infNFSe') || elemento(doc, 'infDPS')) return 'NFS-e'
  return null
}

function cnpjValido(valor) {
  const cnpj = valor && mascararCnpj(valor)
  return cnpj && validarCnpj(cnpj) ? cnpj : null
}

function lerChave(doc) {
  const informada =
    texto(doc, 'chNFe') ??
    texto(doc, 'chNF3e') ??
    (elemento(doc, 'infNFe') ?? elemento(doc, 'infNF3e'))?.getAttribute('Id')?.replace(/^NF(?:3e|e)/, '')
  return informada && validarChaveAcesso(informada) ? informada : null
}

function lerReferencia(doc) {
  const contrato = somenteDigitos(texto(doc, 'compra', 'xCont') ?? '')
  if (contrato) return { tipoReferencia: 'CTT', numeroReferencia: contrato.slice(-12) }

  const pedido = somenteDigitos(texto(doc, 'compra', 'xPed') ?? texto(doc, 'det', 'prod', 'xPed') ?? '')
  if (pedido) return { tipoReferencia: 'OC', numeroReferencia: pedido.slice(-12) }

  // Muitos emissores informam OC/contrato apenas nas informações complementares.
  const complementares = ['infCpl', 'xInfComp', 'infAdFisco'].map((tag) => texto(doc, tag) ?? '').join(' ')
  return extrairReferencia(complementares)
}

function lerVencimentos(doc) {
  return [...elementos(doc, 'dVenc'), ...elementos(doc, 'dVencFat')]
    .map((tag) => dataXmlParaBr(tag.textContent.trim()))
    .filter(Boolean)
    .sort((a, b) => a.split('/').reverse().join('').localeCompare(b.split('/').reverse().join('')))
}

/**
 * @param {Document} doc  XML já interpretado (DOMParser)
 * @returns {{ tipoDocumento: string|null, campos: object, nomesFornecedor: string[], chaveAcesso: string|null, avisos: string[] }}
 */
export function extrairDadosXml(doc) {
  const tipoDocumento = identificarTipo(doc)
  if (!tipoDocumento) {
    return {
      tipoDocumento: null,
      campos: {},
      nomesFornecedor: [],
      chaveAcesso: null,
      avisos: ['O XML não foi reconhecido como nota fiscal (NF-e, NF3e ou NFS-e).'],
    }
  }

  const avisos = []
  const emitente = elemento(doc, 'emit')
  const nomesFornecedor = [texto(emitente, 'xFant'), texto(emitente, 'xNome')].filter(Boolean)
  const numero = texto(doc, 'ide', 'nNF') ?? texto(doc, 'nNFSe') ?? texto(doc, 'nNF')
  const vencimentos = lerVencimentos(doc)
  if (vencimentos.length > 1) {
    avisos.push(`A nota possui ${vencimentos.length} parcelas; foi usado o primeiro vencimento (${vencimentos[0]}).`)
  }
  if (!vencimentos.length) avisos.push('O XML não informa a data de vencimento — preencha manualmente.')

  const tPag = elementos(doc, 'tPag')
    .map((tag) => PAGAMENTO_POR_TPAG[Number(tag.textContent.trim())])
    .find(Boolean)

  const campos = {
    cnpjEmitente: cnpjValido(texto(emitente, 'CNPJ')),
    numeroNf: numero ? semZerosAEsquerda(somenteDigitos(numero)).slice(0, 9) : null,
    fornecedor: nomesFornecedor[0] ?? null,
    dataEmissao: dataXmlParaBr(texto(doc, 'ide', 'dhEmi') ?? texto(doc, 'ide', 'dEmi') ?? texto(doc, 'dhEmi')),
    cnpjDestinatario: cnpjValido(texto(doc, 'dest', 'CNPJ') ?? texto(doc, 'toma', 'CNPJ')),
    ...lerReferencia(doc),
    pagamento: tPag ?? null,
    vencimento: vencimentos[0] ?? null,
  }

  return { tipoDocumento, campos, nomesFornecedor, chaveAcesso: lerChave(doc), avisos }
}
