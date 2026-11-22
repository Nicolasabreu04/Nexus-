import { gerarNomenclatura, montarPastaDestino } from '../utils/nomenclatura.js'
import { lerDocumentosDb } from './api/colecoes.js'
import { ErroDeNegocio } from './api/erros.js'
import { salvarColecao, simularLatencia } from './api/mockDb.js'
import { gravarEventosDoDocumento } from './historicoService.js'

/**
 * Serviço de documentos fiscais.
 * Hoje: dados demonstrativos no navegador. Futuro: chamadas à API FastAPI.
 */

/** Lista todos os documentos, do mais recente ao mais antigo. Futuro: GET /documentos */
export async function listarDocumentos() {
  await simularLatencia()
  return lerDocumentosDb()
}

/**
 * Registra uma nota classificada. Futuro: POST /documentos (multipart, com o arquivo).
 *
 * Nesta versão o arquivo NÃO é armazenado nem movido: apenas seus metadados
 * (nome, extensão, tamanho). A movimentação para /DOCUMENTOS/{AREA}/{FILIAL}/
 * será feita pelo backend Python.
 *
 * `dados.chaveAcesso` (quando lida do documento), `dados.origemDados` ('xml' | 'pdf' | 'manual')
 * e `dados.leituraAutomatica` ({ camposLidos, camposSugeridos }) ficam registrados para rastreabilidade.
 * As operações também são gravadas no histórico de processamento.
 *
 * @param {{ dados: object, arquivo: { nome: string, extensao: string, tamanho: number }, responsavel: string }} entrada
 * @throws {ErroDeNegocio} se a mesma chave de acesso, ou a mesma NF do mesmo fornecedor, já estiver registrada.
 */
export async function registrarDocumento({ dados, arquivo, responsavel }) {
  await simularLatencia(700)
  const documentos = lerDocumentosDb()

  if (dados.chaveAcesso && documentos.some((d) => d.chaveAcesso === dados.chaveAcesso)) {
    throw new ErroDeNegocio(`Esta nota (chave de acesso terminada em ${dados.chaveAcesso.slice(-8)}) já está registrada.`)
  }
  const duplicado = documentos.find((d) => d.numeroNf === dados.numeroNf && d.fornecedor === dados.fornecedor)
  if (duplicado) {
    throw new ErroDeNegocio(`A NF ${dados.numeroNf} de ${dados.fornecedor} já está registrada no sistema.`)
  }

  const agora = new Date().toISOString()
  const documento = {
    id: `doc-${Date.now().toString(36)}`,
    ...dados,
    arquivoOriginal: arquivo,
    nomeFinal: gerarNomenclatura({ ...dados, extensao: arquivo.extensao }),
    pastaDestino: montarPastaDestino(dados),
    status: 'processado',
    observacao: null,
    recebidoEm: agora,
    processadoEm: agora,
    responsavel,
  }

  salvarColecao('documentos', [documento, ...documentos])
  gravarEventosDoDocumento(documento)
  return documento
}
