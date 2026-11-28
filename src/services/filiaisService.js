import { normalizarCnpj } from '../utils/masks.js'
import { lerDocumentosDb, lerFiliaisDb } from './api/colecoes.js'
import { ErroDeNegocio } from './api/erros.js'
import { salvarColecao, simularLatencia } from './api/mockDb.js'
import { calcularUso, detalharUso } from './api/uso.js'
import { MODO_API } from './api/modo.js'
import * as remoto from './remoto/index.js'

/**
 * Serviço de filiais.
 * Modo offline: dados no navegador. Modo servidor: GET/POST/PUT /filiais e PATCH /filiais/{id}/status.
 *
 * Filiais não são excluídas: são desativadas. Assim os documentos já registrados
 * continuam apontando para uma filial existente (integridade referencial).
 */

const lerFiliais = lerFiliaisDb
const comUso = (filial, documentos) => ({ ...filial, ...calcularUso(documentos, 'filial', filial.sigla) })

function normalizar(dados) {
  return {
    nome: dados.nome.trim(),
    sigla: dados.sigla.trim().toUpperCase(),
    cnpj: normalizarCnpj(dados.cnpj) || null,
    cidade: dados.cidade.trim(),
    uf: dados.uf,
  }
}

function garantirUnicidade(filiais, dados, idAtual = null) {
  const outras = filiais.filter((f) => f.id !== idAtual)
  if (outras.some((f) => f.sigla === dados.sigla)) {
    throw new ErroDeNegocio(`Já existe uma filial com a sigla ${dados.sigla}.`, { campo: 'sigla' })
  }
  const mesmoCnpj = dados.cnpj && outras.find((f) => f.cnpj && normalizarCnpj(f.cnpj) === dados.cnpj)
  if (mesmoCnpj) {
    throw new ErroDeNegocio(`Este CNPJ já está cadastrado para a filial ${mesmoCnpj.sigla}.`, { campo: 'cnpj' })
  }
}

/** Lista as filiais com a quantidade de documentos de cada uma. Modo servidor: GET /filiais */
export async function listarFiliais() {
  if (MODO_API) return remoto.listarFiliais()
  await simularLatencia(150)
  const documentos = lerDocumentosDb()
  return lerFiliais().map((filial) => comUso(filial, documentos))
}

/** Detalhes de uso de uma filial. Modo servidor: GET /filiais/{id}/uso */
export async function obterUsoFilial(sigla) {
  if (MODO_API) return remoto.obterUsoFilial(sigla)
  await simularLatencia(150)
  return detalharUso(lerDocumentosDb(), 'filial', sigla)
}

/** Modo servidor: POST /filiais */
export async function criarFilial(dados) {
  if (MODO_API) return remoto.criarFilial(dados)
  await simularLatencia(400)
  const filiais = lerFiliais()
  const filial = { id: `fil-${Date.now().toString(36)}`, ...normalizar(dados), ativa: true }
  garantirUnicidade(filiais, filial)
  salvarColecao('filiais', [...filiais, filial])
  return comUso(filial, lerDocumentosDb())
}

/**
 * Modo servidor: PUT /filiais/{id}
 * A sigla não pode mudar se já houver documentos: ela faz parte do nome dos arquivos
 * e da pasta de destino (/DOCUMENTOS/{AREA}/{FILIAL}/).
 */
export async function atualizarFilial(id, dados) {
  if (MODO_API) return remoto.atualizarFilial(id, dados)
  await simularLatencia(400)
  const filiais = lerFiliais()
  const atual = filiais.find((f) => f.id === id)
  if (!atual) throw new ErroDeNegocio('Filial não encontrada.')

  const alterada = { ...atual, ...normalizar(dados) }
  const documentos = lerDocumentosDb()
  const { totalDocumentos } = calcularUso(documentos, 'filial', atual.sigla)
  if (alterada.sigla !== atual.sigla && totalDocumentos > 0) {
    throw new ErroDeNegocio(`A sigla não pode ser alterada: há ${totalDocumentos} documentos registrados com ${atual.sigla}.`, {
      campo: 'sigla',
    })
  }
  garantirUnicidade(filiais, alterada, id)
  salvarColecao('filiais', filiais.map((f) => (f.id === id ? alterada : f)))
  return comUso(alterada, documentos)
}

/** Ativa ou desativa. Filiais inativas não aparecem na Nova Nota Fiscal. Modo servidor: PATCH /filiais/{id}/status */
export async function alterarStatusFilial(id, ativa) {
  if (MODO_API) return remoto.alterarStatusFilial(id, ativa)
  await simularLatencia(300)
  const filiais = lerFiliais()
  if (!filiais.some((f) => f.id === id)) throw new ErroDeNegocio('Filial não encontrada.')
  salvarColecao('filiais', filiais.map((f) => (f.id === id ? { ...f, ativa } : f)))
}
