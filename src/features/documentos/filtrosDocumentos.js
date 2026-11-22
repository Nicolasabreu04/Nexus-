import { STATUS_DOCUMENTO } from '../../models/status.js'
import { dentroDoIntervalo, intervaloDoPeriodo } from '../../utils/periodos.js'
import { situacaoVencimento } from '../../utils/vencimento.js'

/**
 * Regras de filtro e ordenação da lista de documentos.
 * Funções puras: no backend, viram parâmetros de GET /documentos?filial=…&status=…
 */

/** Filtros aceitos na URL e seus valores padrão. */
export const FILTROS_PADRAO = {
  q: '',
  filial: '',
  departamento: '',
  fornecedor: '',
  tipoReferencia: '',
  pagamento: '',
  status: '',
  periodo: 'tudo',
  de: '',
  ate: '',
  vencimento: '',
  ordem: 'recentes',
}

/** Opções de status, incluindo o agrupamento usado pela Visão Geral. */
export const OPCOES_STATUS = [
  ...Object.entries(STATUS_DOCUMENTO).map(([valor, { rotulo }]) => ({ valor, rotulo })),
  { valor: 'pendente,em_conferencia', rotulo: 'Aguardando conferência (pendente + em conferência)' },
]

export const OPCOES_VENCIMENTO = [
  { valor: 'proximo', rotulo: 'Vencimento nos próximos 7 dias' },
  { valor: 'vencido', rotulo: 'Vencidos' },
]

export const ORDENACOES = [
  { valor: 'recentes', rotulo: 'Recebidos mais recentes' },
  { valor: 'antigos', rotulo: 'Recebidos mais antigos' },
  { valor: 'vencimento', rotulo: 'Vencimento mais próximo' },
  { valor: 'numero', rotulo: 'Número da NF' },
]

const contem = (valor, termo) => valor?.toLowerCase().includes(termo)

export function filtrarDocumentos(documentos, filtros, agora = new Date()) {
  const termo = filtros.q.trim().toLowerCase()
  const status = filtros.status ? filtros.status.split(',') : null
  const intervalo = intervaloDoPeriodo(filtros.periodo, filtros.de, filtros.ate, agora)

  return documentos.filter(
    (d) =>
      (!termo || [d.numeroNf, d.nomeFinal, d.arquivoOriginal?.nome, d.fornecedor].some((v) => contem(v, termo))) &&
      (!filtros.filial || d.filial === filtros.filial) &&
      (!filtros.departamento || d.departamento === filtros.departamento) &&
      (!filtros.fornecedor || d.fornecedor === filtros.fornecedor) &&
      (!filtros.tipoReferencia || d.tipoReferencia === filtros.tipoReferencia) &&
      (!filtros.pagamento || d.pagamento === filtros.pagamento) &&
      (!status || status.includes(d.status)) &&
      dentroDoIntervalo(d.recebidoEm, intervalo) &&
      (!filtros.vencimento || situacaoVencimento(d.vencimento, agora) === filtros.vencimento),
  )
}

const COMPARADORES = {
  recentes: (a, b) => b.recebidoEm.localeCompare(a.recebidoEm),
  antigos: (a, b) => a.recebidoEm.localeCompare(b.recebidoEm),
  vencimento: (a, b) => (a.vencimento ?? '9999').localeCompare(b.vencimento ?? '9999'),
  numero: (a, b) => Number(a.numeroNf) - Number(b.numeroNf),
}

export const ordenarDocumentos = (documentos, ordem) =>
  [...documentos].sort(COMPARADORES[ordem] ?? COMPARADORES.recentes)
