import { USUARIO_DEMO } from '../mocks/usuario.js'
import { criarEvento, eventosDoDocumento } from '../models/eventos.js'
import { lerHistoricoDb } from './api/colecoes.js'
import { salvarColecao, simularLatencia } from './api/mockDb.js'
import { MODO_API } from './api/modo.js'
import * as remoto from './remoto/index.js'

/**
 * Serviço do histórico de processamento (trilha de auditoria).
 * Modo offline: dados no navegador. Modo servidor: GET /historico e GET /documentos/{id}/historico.
 * Os eventos são gravados pelo próprio sistema — não existe "editar histórico".
 */

const maisRecentePrimeiro = (a, b) => b.ocorridoEm.localeCompare(a.ocorridoEm)

/** Todos os eventos, do mais recente ao mais antigo. */
export async function listarEventos() {
  if (MODO_API) return remoto.listarEventos()
  await simularLatencia()
  return [...lerHistoricoDb()].sort(maisRecentePrimeiro)
}

/** Eventos de um documento, em ordem cronológica (linha do tempo do documento). */
export async function listarEventosDoDocumento(documentoId) {
  if (MODO_API) return remoto.listarEventosDoDocumento(documentoId)
  await simularLatencia(150)
  return lerHistoricoDb()
    .filter((evento) => evento.documentoId === documentoId)
    .sort((a, b) => a.ocorridoEm.localeCompare(b.ocorridoEm))
}

/**
 * Grava uma operação feita sobre um documento já existente (conferência, correção…).
 * Uso interno da camada de serviços. Cada chamada gera um evento novo (id único).
 *
 * @param {object} documento  Estado do documento APÓS a operação.
 * @param {{ operacao, resultado, detalhe, responsavel }} dados
 */
export function gravarEvento(documento, dados) {
  const evento = criarEvento(documento, {
    ...dados,
    id: `evt-${documento.id}-${dados.operacao}-${Date.now().toString(36)}`,
    ocorridoEm: new Date().toISOString(),
  })
  salvarColecao('historico', [evento, ...lerHistoricoDb()])
}

/**
 * Grava os eventos de um documento recém-registrado.
 * Uso interno da camada de serviços (chamado por registrarDocumento).
 * Eventos com o mesmo id são substituídos — nunca duplicados.
 */
export function gravarEventosDoDocumento(documento) {
  const novos = eventosDoDocumento(documento, { responsavelPadrao: USUARIO_DEMO.nome })
  const ids = new Set(novos.map((evento) => evento.id))
  const existentes = lerHistoricoDb().filter((evento) => !ids.has(evento.id))
  salvarColecao('historico', [...novos, ...existentes].sort(maisRecentePrimeiro))
}
