import { STATUS_DOCUMENTO } from '../models/status.js'
import { gerarNomenclatura, montarPastaDestino } from '../utils/nomenclatura.js'
import { lerDocumentosDb, lerHistoricoDb, lerNomenclaturaDb } from './api/colecoes.js'
import { ErroDeNegocio } from './api/erros.js'
import { salvarColecao, simularLatencia } from './api/mockDb.js'
import { gravarEvento, gravarEventosDoDocumento } from './historicoService.js'
import { MODO_API } from './api/modo.js'
import * as remoto from './remoto/index.js'

/**
 * Serviço de documentos fiscais.
 * Modo offline: dados no navegador. Modo servidor: API FastAPI (src/services/remoto).
 */

/** Lista todos os documentos, do mais recente ao mais antigo. Modo servidor: GET /documentos */
export async function listarDocumentos() {
  if (MODO_API) return remoto.listarDocumentos()
  await simularLatencia()
  return lerDocumentosDb()
}

/**
 * Registra uma nota classificada. Modo servidor: POST /api/documentos (multipart, com o arquivo).
 *
 * Nesta versão o arquivo NÃO é armazenado nem movido: apenas seus metadados
 * (nome, extensão, tamanho). A movimentação para /DOCUMENTOS/{AREA}/{FILIAL}/
 * será feita pelo backend Python.
 *
 * `dados.chaveAcesso` (quando lida do documento), `dados.origemDados` ('xml' | 'pdf' | 'manual')
 * e `dados.leituraAutomatica` ({ camposLidos, camposSugeridos }) ficam registrados para rastreabilidade.
 * As operações também são gravadas no histórico de processamento.
 *
 * O nome final segue o layout de renomeação vigente; a versão do layout fica registrada
 * no documento (`versaoNomenclatura`). Mudanças futuras no layout não renomeiam
 * documentos já organizados.
 *
 * @param {{ dados: object, arquivo: { nome: string, extensao: string, tamanho: number }, conteudo?: File,
 *           responsavel: string }} entrada  `conteudo`: o arquivo em si (usado no modo servidor).
 * @throws {ErroDeNegocio} se a mesma chave de acesso, ou a mesma NF do mesmo fornecedor, já estiver registrada.
 */
export async function registrarDocumento({ dados, arquivo, conteudo, responsavel }) {
  if (MODO_API) return remoto.registrarDocumento({ dados, conteudo })
  await simularLatencia(700)
  const documentos = lerDocumentosDb()

  if (dados.chaveAcesso && documentos.some((d) => d.chaveAcesso === dados.chaveAcesso)) {
    throw new ErroDeNegocio(`Esta nota (chave de acesso terminada em ${dados.chaveAcesso.slice(-8)}) já está registrada.`)
  }
  const duplicado = documentos.find((d) => d.numeroNf === dados.numeroNf && d.fornecedor === dados.fornecedor)
  if (duplicado) {
    throw new ErroDeNegocio(`A NF ${dados.numeroNf} de ${dados.fornecedor} já está registrada no sistema.`)
  }

  const modelo = lerNomenclaturaDb()
  const agora = new Date().toISOString()
  const documento = {
    id: `doc-${Date.now().toString(36)}`,
    ...dados,
    arquivoOriginal: arquivo,
    nomeFinal: gerarNomenclatura({ ...dados, extensao: arquivo.extensao }, modelo),
    versaoNomenclatura: modelo.versao,
    pastaDestino: montarPastaDestino(dados),
    status: 'processado',
    observacao: null,
    recebidoEm: agora,
    processadoEm: agora,
    responsavel,
  }

  salvarColecao('documentos', [documento, ...documentos])
  gravarEventosDoDocumento(documento)
  return documento
}

// --- Ciclo de vida do documento ---------------------------------------------------
//
//   pendente ──► em_conferencia ──► processado
//      │               │                ▲
//      └──────►  inconsistente ─────────┘  (após correção)
//
// Cada transição grava um evento no histórico com o responsável.

/** Situações em que o documento ainda pode ser conferido e classificado. */
export const STATUS_EM_ABERTO = ['pendente', 'em_conferencia', 'inconsistente']

function atualizarDocumento(id, alterar) {
  // Garante que o histórico inicial já exista ANTES da alteração; senão ele seria
  // reconstruído a partir do documento já alterado e duplicaria o evento desta ação.
  lerHistoricoDb()
  const documentos = lerDocumentosDb()
  const atual = documentos.find((d) => d.id === id)
  if (!atual) throw new ErroDeNegocio('Documento não encontrado.')
  const novo = alterar(atual)
  salvarColecao('documentos', documentos.map((d) => (d.id === id ? novo : d)))
  return novo
}

function exigirStatus(documento, permitidos, acao) {
  if (!permitidos.includes(documento.status)) {
    throw new ErroDeNegocio(`Não é possível ${acao}: o documento está "${STATUS_DOCUMENTO[documento.status]?.rotulo ?? documento.status}".`)
  }
}

/** Pendente → em conferência. Modo servidor: POST /documentos/{id}/enviar-conferencia */
export async function enviarParaConferencia(id, responsavel) {
  if (MODO_API) return remoto.enviarParaConferencia(id)
  await simularLatencia(300)
  const documento = atualizarDocumento(id, (atual) => {
    exigirStatus(atual, ['pendente'], 'enviar para conferência')
    return { ...atual, status: 'em_conferencia' }
  })
  gravarEvento(documento, {
    operacao: 'envio_conferencia',
    resultado: 'pendente',
    detalhe: 'Enviado para conferência dos dados',
    responsavel,
  })
  return documento
}

/** Pendente/em conferência → com inconsistência. Modo servidor: POST /documentos/{id}/inconsistencia */
export async function registrarInconsistencia(id, observacao, responsavel) {
  if (MODO_API) return remoto.registrarInconsistencia(id, observacao)
  await simularLatencia(300)
  const documento = atualizarDocumento(id, (atual) => {
    exigirStatus(atual, ['pendente', 'em_conferencia'], 'registrar inconsistência')
    return { ...atual, status: 'inconsistente', observacao: observacao.trim() }
  })
  gravarEvento(documento, { operacao: 'validacao', resultado: 'falha', detalhe: documento.observacao, responsavel })
  return documento
}

/**
 * Conclui a conferência: aplica os dados de classificação, gera o nome final com o
 * layout vigente e marca como processado. Modo servidor: POST /documentos/{id}/classificar
 *
 * @param {{ filial, departamento, tipoReferencia, numeroReferencia, pagamento, vencimento }} dados  vencimento em ISO
 */
export async function concluirClassificacao(id, dados, responsavel) {
  if (MODO_API) return remoto.concluirClassificacao(id, dados)
  await simularLatencia(500)
  const modelo = lerNomenclaturaDb()
  const agora = new Date().toISOString()

  const documento = atualizarDocumento(id, (atual) => {
    exigirStatus(atual, STATUS_EM_ABERTO, 'classificar')
    if (atual.dataEmissao && dados.vencimento < atual.dataEmissao) {
      throw new ErroDeNegocio('O vencimento não pode ser anterior à data de emissão da nota.')
    }
    const classificado = { ...atual, ...dados }
    return {
      ...classificado,
      nomeFinal: gerarNomenclatura({ ...classificado, extensao: atual.arquivoOriginal.extensao }, modelo),
      versaoNomenclatura: modelo.versao,
      pastaDestino: montarPastaDestino(classificado),
      status: 'processado',
      observacao: null,
      processadoEm: agora,
      responsavel,
    }
  })

  gravarEvento(documento, {
    operacao: 'classificacao',
    resultado: 'sucesso',
    detalhe: `Conferido e classificado em ${documento.pastaDestino}`,
    responsavel,
  })
  return documento
}

/** Quantidade de documentos que exigem ação (menu lateral). Modo servidor: GET /documentos/pendencias */
export async function contarDocumentosEmAberto() {
  if (MODO_API) return remoto.contarDocumentosEmAberto()
  await simularLatencia(100)
  return lerDocumentosDb().filter((d) => STATUS_EM_ABERTO.includes(d.status)).length
}
