import { gerarDocumentosDemo } from '../../mocks/documentos.js'
import { USUARIO_DEMO } from '../../mocks/usuario.js'
import { eventosDoDocumento } from '../../models/eventos.js'
import { lerColecao } from './mockDb.js'

/**
 * Coleções do "banco" demonstrativo compartilhadas entre serviços.
 * Futuro: deixam de existir — cada serviço chama o endpoint correspondente da API.
 */

export const lerDocumentosDb = () => lerColecao('documentos', gerarDocumentosDemo)

/** Histórico inicial: reconstruído a partir dos documentos existentes. */
export const lerHistoricoDb = () =>
  lerColecao('historico', () =>
    lerDocumentosDb()
      .flatMap((documento) => eventosDoDocumento(documento, { responsavelPadrao: USUARIO_DEMO.nome }))
      .sort((a, b) => b.ocorridoEm.localeCompare(a.ocorridoEm)),
  )
