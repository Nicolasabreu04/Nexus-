import { ErroDeNegocio } from './api/erros.js'
import { MODO_API } from './api/modo.js'
import { registrarDocumento } from './documentosService.js'
import { gerarZipDosDocumentos } from './exportacaoService.js'
import * as remoto from './remoto/index.js'

/**
 * Registro de várias notas de uma vez (Notas em lote).
 *
 * - offline: registra nota por nota no navegador e monta o ZIP aqui mesmo;
 * - servidor: POST /api/lotes (os arquivos vão para o servidor, que renomeia e guarda
 *   em DOCUMENTOS/{ÁREA}/{FILIAL}/) e o ZIP vem pronto de GET /api/lotes/{id}/zip.
 *
 * Cada nota é independente: uma recusada não impede as outras.
 *
 * @param {{ dados: object, arquivo: File }[]} itens  dados já conferidos de cada nota
 * @param {string} responsavel  usado só no modo offline (no servidor, é quem está logado)
 * @returns {Promise<{ resultados: ({ documento: object } | { erro: string })[], zip: { blob: Blob, nome: string } | null }>}
 */
export async function registrarLote(itens, responsavel) {
  return MODO_API ? registrarNoServidor(itens) : registrarNoNavegador(itens, responsavel)
}

async function registrarNoServidor(itens) {
  const lote = await remoto.registrarLote(itens.map(({ dados, arquivo }) => ({ dados, conteudo: arquivo })))
  const resultados = itens.map((_, indice) => {
    const item = lote.itens.find((i) => i.indice === indice)
    return item?.sucesso ? { documento: item.documento } : { erro: item?.erro?.mensagem ?? 'Não registrada.' }
  })
  const zip = lote.id ? await remoto.baixarZipLote(lote.id) : null
  return { resultados, zip }
}

async function registrarNoNavegador(itens, responsavel) {
  const resultados = []
  const registrados = []
  for (const { dados, arquivo } of itens) {
    try {
      const documento = await registrarDocumento({
        dados,
        arquivo: { nome: arquivo.name, extensao: arquivo.name.split('.').pop().toLowerCase(), tamanho: arquivo.size },
        responsavel,
      })
      resultados.push({ documento })
      registrados.push({ documento, arquivo })
    } catch (erro) {
      resultados.push({ erro: erro instanceof ErroDeNegocio ? erro.message : 'Erro inesperado ao registrar.' })
    }
  }
  const zip = registrados.length ? await gerarZipDosDocumentos(registrados) : null
  return { resultados, zip }
}
