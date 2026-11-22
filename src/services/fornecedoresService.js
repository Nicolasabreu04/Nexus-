import { FORNECEDORES_DEMO } from '../mocks/fornecedores.js'
import { lerColecao, simularLatencia } from './api/mockDb.js'

/** Lista os fornecedores cadastrados. Futuro: GET /fornecedores */
export async function listarFornecedores() {
  await simularLatencia(150)
  return lerColecao('fornecedores', () => FORNECEDORES_DEMO)
}
