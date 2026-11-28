import { extensaoDoArquivo } from '../models/arquivos.js'
import { extrairDadosTexto } from '../utils/leitura/danfeTexto.js'
import { extrairDadosXml } from '../utils/leitura/nfeXml.js'

/**
 * Leitura automática do documento fiscal.
 * Feita no navegador (XML estruturado e texto de PDF), nos dois modos. A API também lê XML/PDF
 * (POST /api/documentos/leitura), ponto de partida para o OCR de PDFs digitalizados.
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
  return { origem: 'pdf', ...extrairDadosTexto(await extrairTextoPdf(arquivo)) }
}
