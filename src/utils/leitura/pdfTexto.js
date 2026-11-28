import { GlobalWorkerOptions, getDocument } from 'pdfjs-dist'
import urlDoWorker from 'pdfjs-dist/build/pdf.worker.min.mjs?url'

GlobalWorkerOptions.workerSrc = urlDoWorker

/**
 * Extrai o texto das primeiras páginas de um PDF, uma linha por linha do documento.
 * Módulo carregado sob demanda: o pdf.js só é baixado quando um PDF é lido.
 *
 * @param {File} arquivo
 * @returns {Promise<string>}
 */
export async function extrairTextoPdf(arquivo, { maximoDePaginas = 3 } = {}) {
  // No pdf.js 6, quem libera a memória é a tarefa de carregamento (o documento não tem mais destroy()).
  const tarefa = getDocument({ data: new Uint8Array(await arquivo.arrayBuffer()) })
  const pdf = await tarefa.promise
  try {
    const linhas = []
    for (let numero = 1; numero <= Math.min(pdf.numPages, maximoDePaginas); numero++) {
      const pagina = await pdf.getPage(numero)
      const { items } = await pagina.getTextContent()
      let linha = ''
      for (const item of items) {
        if (!('str' in item)) continue
        linha += `${item.str} `
        if (item.hasEOL) {
          linhas.push(linha.replace(/\s+/g, ' ').trim())
          linha = ''
        }
      }
      if (linha.trim()) linhas.push(linha.replace(/\s+/g, ' ').trim())
    }
    return linhas.join('\n')
  } finally {
    await tarefa.destroy()
  }
}
