import { modeloNomenclaturaSchema } from '../schemas/nomenclaturaSchema.js'
import { lerDocumentosDb, lerNomenclaturaDb } from './api/colecoes.js'
import { ErroDeNegocio } from './api/erros.js'
import { salvarColecao, simularLatencia } from './api/mockDb.js'
import { MODO_API } from './api/modo.js'
import * as remoto from './remoto/index.js'

/**
 * Layout da renomeação (padrão de nomenclatura) da empresa.
 * Modo servidor: GET /configuracoes/nomenclatura e PUT /configuracoes/nomenclatura (perfil administrador).
 *
 * Cada alteração gera uma nova versão. O novo layout vale para as notas processadas
 * a partir dali; documentos já organizados mantêm o nome com que foram renomeados.
 */

/** Layout vigente e quantos documentos já foram nomeados (com qualquer versão). */
export async function obterModeloNomenclatura() {
  if (MODO_API) return remoto.obterModeloNomenclatura()
  await simularLatencia(150)
  return { ...lerNomenclaturaDb(), documentosNomeados: lerDocumentosDb().filter((d) => d.nomeFinal).length }
}

/**
 * Salva um novo layout. Modo servidor: PUT /configuracoes/nomenclatura
 * @param {{ segmentos, separador, prefixoNf, formatoVencimento }} dados
 * @param {string} responsavel
 */
export async function salvarModeloNomenclatura(dados, responsavel) {
  if (MODO_API) return remoto.salvarModeloNomenclatura(dados)
  await simularLatencia(400)
  const validacao = modeloNomenclaturaSchema.safeParse(dados)
  if (!validacao.success) throw new ErroDeNegocio(validacao.error.issues[0].message)

  const atual = lerNomenclaturaDb()
  const novo = {
    ...validacao.data,
    versao: atual.versao + 1,
    atualizadoEm: new Date().toISOString(),
    atualizadoPor: responsavel,
  }
  salvarColecao('nomenclatura', novo)
  return novo
}
