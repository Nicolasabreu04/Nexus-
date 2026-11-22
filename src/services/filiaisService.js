import { FILIAIS_DEMO } from '../mocks/filiais.js'
import { lerColecao, simularLatencia } from './api/mockDb.js'

/** Lista as filiais cadastradas. Futuro: GET /filiais */
export async function listarFiliais() {
  await simularLatencia(150)
  return lerColecao('filiais', () => FILIAIS_DEMO)
}
