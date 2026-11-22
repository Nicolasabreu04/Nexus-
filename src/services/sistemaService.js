import { lerDocumentosDb, lerFiliaisDb, lerFornecedoresDb, lerHistoricoDb, lerNomenclaturaDb } from './api/colecoes.js'
import { apagarColecoes, medirArmazenamento, simularLatencia } from './api/mockDb.js'

/**
 * Manutenção dos dados da aplicação (Configurações → Dados da aplicação).
 * Nesta fase os dados ficam no navegador; com o backend, estas ações passam a ser
 * administrativas (backup e restauração do banco) e saem da interface do usuário comum.
 */

/** Totais e espaço ocupado. */
export async function obterEstatisticasDados() {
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
  await simularLatencia(500)
  apagarColecoes()
  // Recria imediatamente, na ordem em que as coleções dependem umas das outras.
  lerNomenclaturaDb()
  lerFiliaisDb()
  lerFornecedoresDb()
  lerDocumentosDb()
  lerHistoricoDb()
}
