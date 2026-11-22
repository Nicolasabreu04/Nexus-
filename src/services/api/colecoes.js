import { gerarDocumentosDemo } from '../../mocks/documentos.js'
import { FILIAIS_DEMO } from '../../mocks/filiais.js'
import { FORNECEDORES_DEMO } from '../../mocks/fornecedores.js'
import { USUARIO_DEMO } from '../../mocks/usuario.js'
import { MODELO_NOMENCLATURA_PADRAO } from '../../models/nomenclatura.js'
import { eventosDoDocumento } from '../../models/eventos.js'
import { lerColecao } from './mockDb.js'

/**
 * Coleções do "banco" demonstrativo compartilhadas entre serviços.
 * Futuro: deixam de existir — cada serviço chama o endpoint correspondente da API.
 */

export const lerDocumentosDb = () => lerColecao('documentos', gerarDocumentosDemo)
export const lerFiliaisDb = () => lerColecao('filiais', () => FILIAIS_DEMO)
export const lerFornecedoresDb = () => lerColecao('fornecedores', () => FORNECEDORES_DEMO)
/** Layout da renomeação configurado pela empresa (um único registro). */
export const lerNomenclaturaDb = () => lerColecao('nomenclatura', () => MODELO_NOMENCLATURA_PADRAO)

/** Histórico inicial: reconstruído a partir dos documentos existentes. */
export const lerHistoricoDb = () =>
  lerColecao('historico', () =>
    lerDocumentosDb()
      .flatMap((documento) => eventosDoDocumento(documento, { responsavelPadrao: USUARIO_DEMO.nome }))
      .sort((a, b) => b.ocorridoEm.localeCompare(a.ocorridoEm)),
  )
