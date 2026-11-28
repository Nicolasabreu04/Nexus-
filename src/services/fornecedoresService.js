import { normalizarCnpj } from '../utils/masks.js'
import { lerDocumentosDb, lerFornecedoresDb } from './api/colecoes.js'
import { ErroDeNegocio } from './api/erros.js'
import { salvarColecao, simularLatencia } from './api/mockDb.js'
import { calcularUso, detalharUso } from './api/uso.js'
import { MODO_API } from './api/modo.js'
import * as remoto from './remoto/index.js'

/**
 * Serviço de fornecedores.
 * Modo offline: dados no navegador. Modo servidor: GET/POST/PUT /fornecedores e PATCH /fornecedores/{id}/status.
 *
 * Os documentos guardam o NOME PADRONIZADO do fornecedor (o que vai no nome do arquivo).
 * Por isso ele é único e não muda depois que há documentos registrados.
 */

const lerFornecedores = lerFornecedoresDb
const comUso = (fornecedor, documentos) => ({
  ...fornecedor,
  ...calcularUso(documentos, 'fornecedor', fornecedor.nomePadronizado),
})

function normalizar(dados) {
  return {
    nome: dados.nome.trim(),
    nomePadronizado: dados.nomePadronizado.trim().toUpperCase(),
    cnpj: normalizarCnpj(dados.cnpj) || null,
    numeroContrato: dados.numeroContrato?.trim() || null,
  }
}

function garantirUnicidade(fornecedores, dados, idAtual = null) {
  const outros = fornecedores.filter((f) => f.id !== idAtual)
  const mesmoNome = outros.find((f) => f.nomePadronizado === dados.nomePadronizado)
  if (mesmoNome) {
    throw new ErroDeNegocio(`O nome padronizado ${dados.nomePadronizado} já pertence a "${mesmoNome.nome}".`, {
      campo: 'nomePadronizado',
    })
  }
  const mesmoCnpj = dados.cnpj && outros.find((f) => f.cnpj && normalizarCnpj(f.cnpj) === dados.cnpj)
  if (mesmoCnpj) {
    throw new ErroDeNegocio(`Este CNPJ já está cadastrado para "${mesmoCnpj.nome}".`, { campo: 'cnpj' })
  }
}

/** Lista os fornecedores com a quantidade de documentos de cada um. Modo servidor: GET /fornecedores */
export async function listarFornecedores() {
  if (MODO_API) return remoto.listarFornecedores()
  await simularLatencia(150)
  const documentos = lerDocumentosDb()
  return lerFornecedores().map((fornecedor) => comUso(fornecedor, documentos))
}

/**
 * Nomes de fornecedor que aparecem em documentos, mas não têm cadastro
 * (notas processadas com um fornecedor novo). Modo servidor: GET /fornecedores/sem-cadastro
 */
export async function listarFornecedoresSemCadastro() {
  if (MODO_API) return remoto.listarFornecedoresSemCadastro()
  await simularLatencia(150)
  const cadastrados = new Set(lerFornecedores().map((f) => f.nomePadronizado))
  const contagem = new Map()
  for (const documento of lerDocumentosDb()) {
    if (!cadastrados.has(documento.fornecedor)) {
      contagem.set(documento.fornecedor, (contagem.get(documento.fornecedor) ?? 0) + 1)
    }
  }
  return [...contagem.entries()].map(([nomePadronizado, totalDocumentos]) => ({ nomePadronizado, totalDocumentos }))
}

/** Detalhes de uso de um fornecedor. Modo servidor: GET /fornecedores/{id}/uso */
export async function obterUsoFornecedor(nomePadronizado) {
  if (MODO_API) return remoto.obterUsoFornecedor(nomePadronizado)
  await simularLatencia(150)
  return detalharUso(lerDocumentosDb(), 'fornecedor', nomePadronizado)
}

/** Modo servidor: POST /fornecedores */
export async function criarFornecedor(dados) {
  if (MODO_API) return remoto.criarFornecedor(dados)
  await simularLatencia(400)
  const fornecedores = lerFornecedores()
  const fornecedor = { id: `for-${Date.now().toString(36)}`, ...normalizar(dados), ativo: true }
  garantirUnicidade(fornecedores, fornecedor)
  salvarColecao('fornecedores', [...fornecedores, fornecedor])
  return comUso(fornecedor, lerDocumentosDb())
}

/** Modo servidor: PUT /fornecedores/{id} */
export async function atualizarFornecedor(id, dados) {
  if (MODO_API) return remoto.atualizarFornecedor(id, dados)
  await simularLatencia(400)
  const fornecedores = lerFornecedores()
  const atual = fornecedores.find((f) => f.id === id)
  if (!atual) throw new ErroDeNegocio('Fornecedor não encontrado.')

  const alterado = { ...atual, ...normalizar(dados) }
  const documentos = lerDocumentosDb()
  const { totalDocumentos } = calcularUso(documentos, 'fornecedor', atual.nomePadronizado)
  if (alterado.nomePadronizado !== atual.nomePadronizado && totalDocumentos > 0) {
    throw new ErroDeNegocio(
      `O nome padronizado não pode ser alterado: há ${totalDocumentos} documentos registrados como ${atual.nomePadronizado}.`,
      { campo: 'nomePadronizado' },
    )
  }
  garantirUnicidade(fornecedores, alterado, id)
  salvarColecao('fornecedores', fornecedores.map((f) => (f.id === id ? alterado : f)))
  return comUso(alterado, documentos)
}

/** Ativa ou desativa. Inativos não são sugeridos na Nova Nota Fiscal. Modo servidor: PATCH /fornecedores/{id}/status */
export async function alterarStatusFornecedor(id, ativo) {
  if (MODO_API) return remoto.alterarStatusFornecedor(id, ativo)
  await simularLatencia(300)
  const fornecedores = lerFornecedores()
  if (!fornecedores.some((f) => f.id === id)) throw new ErroDeNegocio('Fornecedor não encontrado.')
  salvarColecao('fornecedores', fornecedores.map((f) => (f.id === id ? { ...f, ativo } : f)))
}
