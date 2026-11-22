import { format, isToday, isYesterday, parseISO } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { OPERACOES, RESULTADOS } from '../../models/eventos.js'
import { capitalizar } from '../../utils/formatters.js'
import { dentroDoIntervalo, intervaloDoPeriodo } from '../../utils/periodos.js'

/**
 * Regras de filtro e agrupamento do histórico de processamento.
 * Funções puras: no backend, viram parâmetros de GET /historico?periodo=…&filial=…
 */

/** Filtros aceitos na URL e seus valores padrão (o histórico abre nos últimos 30 dias). */
export const FILTROS_HISTORICO = {
  q: '',
  periodo: '30d',
  de: '',
  ate: '',
  filial: '',
  departamento: '',
  operacao: '',
  resultado: '',
}

export const OPCOES_OPERACAO = Object.entries(OPERACOES).map(([valor, { rotulo }]) => ({ valor, rotulo }))
export const OPCOES_RESULTADO = Object.entries(RESULTADOS).map(([valor, { rotulo }]) => ({ valor, rotulo }))

const contem = (valor, termo) => valor?.toLowerCase().includes(termo)

export function filtrarEventos(eventos, filtros, agora = new Date()) {
  const termo = filtros.q.trim().toLowerCase()
  const intervalo = intervaloDoPeriodo(filtros.periodo, filtros.de, filtros.ate, agora)

  return eventos.filter(
    (e) =>
      (!termo ||
        [e.numeroNf, e.nomeDocumento, e.fornecedor, e.responsavel, e.detalhe].some((v) => contem(v, termo))) &&
      (!filtros.filial || e.filial === filtros.filial) &&
      (!filtros.departamento || e.departamento === filtros.departamento) &&
      (!filtros.operacao || e.operacao === filtros.operacao) &&
      (!filtros.resultado || e.resultado === filtros.resultado) &&
      dentroDoIntervalo(e.ocorridoEm, intervalo),
  )
}

/** Totais exibidos no topo da página, para os eventos já filtrados. */
export function resumirEventos(eventos) {
  return {
    total: eventos.length,
    classificacoes: eventos.filter((e) => e.operacao === 'classificacao').length,
    aguardando: eventos.filter((e) => e.resultado === 'pendente').length,
    inconsistencias: eventos.filter((e) => e.resultado === 'falha').length,
  }
}

function rotuloDoDia(data, agora) {
  if (isToday(data)) return 'Hoje'
  if (isYesterday(data)) return 'Ontem'
  const formato = data.getFullYear() === agora.getFullYear() ? "EEEE, d 'de' MMMM" : "EEEE, d 'de' MMMM 'de' yyyy"
  return capitalizar(format(data, formato, { locale: ptBR }))
}

/**
 * Agrupa eventos (já em ordem decrescente) por dia, para a linha do tempo.
 * @returns {{ chave: string, rotulo: string, eventos: object[] }[]}
 */
export function agruparPorDia(eventos, agora = new Date()) {
  const grupos = []
  for (const evento of eventos) {
    const data = parseISO(evento.ocorridoEm)
    const chave = format(data, 'yyyy-MM-dd')
    if (grupos.at(-1)?.chave !== chave) grupos.push({ chave, rotulo: rotuloDoDia(data, agora), eventos: [] })
    grupos.at(-1).eventos.push(evento)
  }
  return grupos
}
