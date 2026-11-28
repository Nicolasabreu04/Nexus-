import { brParaIso } from '../datas.js'
import { mascararCnpj } from '../masks.js'
import { validarCnpj } from '../validators.js'
import { decomporChaveAcesso, encontrarChaveAcesso } from './chaveAcesso.js'
import { extrairReferencia, normalizarTexto, semZerosAEsquerda } from './comum.js'

/**
 * Leitura aproximada do texto de um PDF (DANFE ou nota em layout livre).
 * Diferente do XML, aqui os dados são localizados por rótulos e padrões —
 * por isso todo campo preenchido deve ser conferido pelo usuário.
 */

const DATA = String.raw`(\d{2}\/\d{2}\/\d{4})`
const CNPJ_FORMATADO = /\b[0-9A-Z]{2}\.[0-9A-Z]{3}\.[0-9A-Z]{3}\/[0-9A-Z]{4}-\d{2}\b/g
const CNPJ_SEM_MASCARA = /\b\d{14}\b/g

/** Primeira data válida logo após um dos rótulos informados. */
function dataAposRotulo(texto, rotulos) {
  for (const rotulo of rotulos) {
    const encontrado = new RegExp(String.raw`${rotulo}\D{0,40}?${DATA}`).exec(texto)
    if (encontrado && brParaIso(encontrado[1])) return encontrado[1]
  }
  return null
}

/** CNPJs válidos na ordem em que aparecem, sem repetição. */
function listarCnpjs(texto) {
  const encontrados = [...texto.matchAll(CNPJ_FORMATADO), ...texto.matchAll(CNPJ_SEM_MASCARA)]
    .sort((a, b) => a.index - b.index)
    .map((m) => mascararCnpj(m[0]))
    .filter(validarCnpj)
  return [...new Set(encontrados)]
}

function lerNumeroNf(texto) {
  // Formato do DANFE: "Nº 000.123.456"; depois, formas livres ("NF 123", "Nota fiscal nº 123").
  const padroes = [
    /\bN[º°O]\.?\s*:?\s*(\d{3}\.\d{3}\.\d{3})\b/,
    /\b(?:NOTA\s+FISCAL|NF-?E?|NFS-?E)\s*(?:N[º°O]\.?)?\s*:?\s*(\d{1,9})\b/,
    /\bN[º°O]\.?\s*:?\s*(\d{1,9})\b/,
  ]
  for (const padrao of padroes) {
    const encontrado = padrao.exec(texto)
    if (encontrado) return semZerosAEsquerda(encontrado[1].replace(/\./g, ''))
  }
  return null
}

function lerFornecedor(texto) {
  const padroes = [
    // Canhoto do DANFE: "RECEBEMOS DE <RAZÃO SOCIAL> OS PRODUTOS…"
    /RECEBEMOS\s+DE\s+(.{3,90}?)\s+OS\s+PRODUTOS/,
    /(?:RAZAO\s+SOCIAL|NOME\s*\/\s*RAZAO\s+SOCIAL|EMITENTE|PRESTADOR(?:\s+DE\s+SERVICOS)?)\s*:?\s*([^\n]{3,90}?)\s*(?:\n|CNPJ|$)/,
  ]
  for (const padrao of padroes) {
    const nome = padrao.exec(texto)?.[1]?.trim()
    if (nome && /[A-Z]{2}/.test(nome)) return nome
  }
  return null
}

function lerPagamento(texto) {
  const boleto = /\bBOLETO\b/.test(texto)
  const deposito = /\bDEPOSITO\b|\bTRANSFERENCIA\s+BANCARIA\b/.test(texto)
  if (boleto === deposito) return null // nenhum ou ambos: ambíguo
  return boleto ? 'BB' : 'DB'
}

/**
 * @param {string} textoOriginal  Texto extraído do PDF (uma linha por linha do documento).
 */
export function extrairDadosTexto(textoOriginal = '') {
  const texto = normalizarTexto(textoOriginal)

  if (texto.replace(/\s/g, '').length < 30) {
    return {
      tipoDocumento: null,
      campos: {},
      nomesFornecedor: [],
      chaveAcesso: null,
      avisos: [
        'O PDF não contém texto selecionável (provavelmente é uma imagem digitalizada). ' +
          'A leitura de imagens (OCR) é feita pelo servidor: use o sistema no modo servidor, ou preencha manualmente.',
      ],
    }
  }

  const chaveAcesso = encontrarChaveAcesso(texto)
  const dadosChave = chaveAcesso ? decomporChaveAcesso(chaveAcesso) : null
  const cnpjs = listarCnpjs(texto)
  const cnpjEmitente = dadosChave?.cnpjEmitente ?? cnpjs[0] ?? null
  const fornecedor = lerFornecedor(texto)

  const campos = {
    cnpjEmitente,
    numeroNf: dadosChave?.numeroNf ?? lerNumeroNf(texto),
    fornecedor,
    dataEmissao: dataAposRotulo(texto, [String.raw`DATA\s+D[AE]\s+EMISSAO`, 'EMISSAO', 'EMITIDA\\s+EM']),
    cnpjDestinatario: cnpjs.find((cnpj) => cnpj !== cnpjEmitente) ?? null,
    ...extrairReferencia(texto),
    pagamento: lerPagamento(texto),
    vencimento: dataAposRotulo(texto, [String.raw`DATA\s+D[OE]\s+VENCIMENTO`, String.raw`VENC(?:IMENTO|TO|\.)?`]),
  }

  const avisos = ['Leitura de PDF é aproximada: confira todos os campos com o documento.']
  if (!chaveAcesso) avisos.push('Chave de acesso não encontrada no PDF — número e CNPJ foram localizados por aproximação.')

  return {
    tipoDocumento: chaveAcesso ? 'DANFE' : null,
    campos,
    nomesFornecedor: fornecedor ? [fornecedor] : [],
    chaveAcesso,
    avisos,
  }
}
