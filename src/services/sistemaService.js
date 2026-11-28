import { lerDocumentosDb, lerFiliaisDb, lerFornecedoresDb, lerHistoricoDb, lerNomenclaturaDb } from './api/colecoes.js'
import { apagarColecoes, medirArmazenamento, simularLatencia } from './api/mockDb.js'
import { ErroDeNegocio } from './api/erros.js'
import { MODO_API } from './api/modo.js'
import * as remoto from './remoto/index.js'

/**
 * Manutenção dos dados da aplicação (Configurações → Dados da aplicação).
 * Nesta fase os dados ficam no navegador; com o backend, estas ações passam a ser
 * administrativas (backup e restauração do banco) e saem da interface do usuário comum.
 */

/** Totais e espaço ocupado. */
export async function obterEstatisticasDados() {
  if (MODO_API) return remoto.obterEstatisticasDados()
  await simularLatencia(150)
  return {
    documentos: lerDocumentosDb().length,
    eventos: lerHistoricoDb().length,
    filiais: lerFiliaisDb().length,
    fornecedores: lerFornecedoresDb().length,
    bytes: medirArmazenamento(),
  }
}

/** Cópia de todos os dados em JSON (backup manual). */
export async function exportarDados() {
  if (MODO_API) return remoto.exportarDados()
  await simularLatencia(200)
  return {
    sistema: 'NEXUS NF',
    exportadoEm: new Date().toISOString(),
    nomenclatura: lerNomenclaturaDb(),
    filiais: lerFiliaisDb(),
    fornecedores: lerFornecedoresDb(),
    documentos: lerDocumentosDb(),
    historico: lerHistoricoDb(),
  }
}

/**
 * Apaga os dados gravados e recria os dados demonstrativos originais.
 * Cadastros, notas processadas e o layout de renomeação voltam ao padrão; preferências e tema, não.
 */
export async function restaurarDadosDemonstrativos() {
  if (MODO_API) throw new ErroDeNegocio('No modo servidor, os dados ficam no banco da API e não são restaurados pela tela.')
  await simularLatencia(500)
  apagarColecoes()
  // Recria imediatamente, na ordem em que as coleções dependem umas das outras.
  lerNomenclaturaDb()
  lerFiliaisDb()
  lerFornecedoresDb()
  lerDocumentosDb()
  lerHistoricoDb()
}
