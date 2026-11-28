import { extensaoDoArquivo } from '../models/arquivos.js'
import { isoParaBr } from '../utils/datas.js'
import { extrairDadosTexto } from '../utils/leitura/danfeTexto.js'
import { extrairDadosXml } from '../utils/leitura/nfeXml.js'
import { mascararCnpj } from '../utils/masks.js'
import { MODO_API } from './api/modo.js'
import * as remoto from './remoto/index.js'

/**
 * Leitura automática do documento fiscal.
 * Feita no navegador (XML estruturado e texto de PDF), nos dois modos.
 * PDF digitalizado (imagem, sem texto): no modo servidor, a leitura é pedida à API, que
 * reconhece o texto por OCR (POST /api/documentos/leitura, programa Tesseract).
 *
 * O resultado é apenas uma SUGESTÃO de preenchimento — o usuário sempre confere.
 *
 * @param {File} arquivo
 * @returns {Promise<{ origem: 'xml'|'pdf', tipoDocumento: string|null, campos: object,
 *                     nomesFornecedor: string[], chaveAcesso: string|null, avisos: string[] }>}
 */
export async function lerDocumentoFiscal(arquivo) {
  const extensao = extensaoDoArquivo(arquivo.name)

  if (extensao === 'xml') {
    const doc = new DOMParser().parseFromString(await arquivo.text(), 'application/xml')
    if (doc.getElementsByTagName('parsererror').length) {
      return {
        origem: 'xml',
        tipoDocumento: null,
        campos: {},
        nomesFornecedor: [],
        chaveAcesso: null,
        avisos: ['O arquivo XML está corrompido ou incompleto — preencha os dados manualmente.'],
      }
    }
    return { origem: 'xml', ...extrairDadosXml(doc) }
  }

  // pdf.js é grande: só é carregado quando um PDF precisa ser lido.
  const { extrairTextoPdf } = await import('../utils/leitura/pdfTexto.js')
  const resultado = { origem: 'pdf', ...extrairDadosTexto(await extrairTextoPdf(arquivo)) }
  if (!MODO_API || !semTexto(resultado)) return resultado

  // PDF escaneado: o servidor lê a imagem por OCR.
  const doServidor = await remoto.lerDocumento(arquivo).catch(() => null)
  return doServidor?.lidoPorOcr ? converterLeituraDoServidor(doServidor) : resultado
}

/** PDF sem nenhum texto selecionável (imagem): nada foi encontrado. */
const semTexto = (resultado) => !resultado.tipoDocumento && !Object.values(resultado.campos).some(Boolean)

/**
 * Leitura feita pela API → mesmo formato da leitura do navegador (datas DD/MM/AAAA, CNPJ com máscara).
 * Só entram os campos lidos do DOCUMENTO: cadastro e histórico são completados depois,
 * no navegador, pelas mesmas regras de sempre (utils/leitura/preenchimento.js).
 */
export function converterLeituraDoServidor(leitura) {
  const campos = {}
  for (const [campo, valor] of Object.entries(leitura.campos)) {
    if (!valor || leitura.origens[campo] !== 'documento' || campo === 'filial') continue
    if (campo === 'dataEmissao' || campo === 'vencimento') campos[campo] = isoParaBr(valor)
    else if (campo.startsWith('cnpj')) campos[campo] = mascararCnpj(valor)
    else campos[campo] = valor
  }
  return {
    origem: 'pdf',
    tipoDocumento: leitura.tipoDocumento,
    campos,
    nomesFornecedor: campos.fornecedor ? [campos.fornecedor] : [],
    chaveAcesso: leitura.chaveAcesso,
    avisos: leitura.avisos,
    lidoPorOcr: true,
  }
}
