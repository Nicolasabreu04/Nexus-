import {
  endOfDay,
  endOfMonth,
  format,
  isWithinInterval,
  parseISO,
  startOfDay,
  startOfMonth,
  subMonths,
} from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { COMPARATIVOS_SEMANA_ANTERIOR } from '../mocks/dashboard.js'
import { DEPARTAMENTOS } from '../models/departamentos.js'
import { capitalizar } from '../utils/formatters.js'
import { fimDaJanelaDeVencimento } from '../utils/vencimento.js'
import { listarDocumentos } from './documentosService.js'
import { MODO_API } from './api/modo.js'
import * as remoto from './remoto/index.js'

/**
 * Resumo da Visão Geral.
 * Os números são CALCULADOS a partir dos documentos registrados: ao processar uma
 * nova nota, o painel reflete a mudança. Modo servidor: GET /dashboard/resumo (cálculo no banco).
 */

const STATUS_AGUARDANDO = ['pendente', 'em_conferencia']
const MESES_NO_GRAFICO = 6
const ITENS_POR_PENDENCIA = 3

const variacaoPercentual = (atual, anterior) => (anterior > 0 ? ((atual - anterior) / anterior) * 100 : null)

const dentro = (valorIso, intervalo) => valorIso != null && isWithinInterval(parseISO(valorIso), intervalo)

const maisRecentePrimeiro = (campo) => (a, b) => b[campo].localeCompare(a[campo])
const maisAntigoPrimeiro = (campo) => (a, b) => a[campo].localeCompare(b[campo])

export async function obterResumoDashboard() {
  if (MODO_API) return remoto.obterResumoDashboard()
  const documentos = await listarDocumentos()
  return calcularResumo(documentos, new Date())
}

function calcularResumo(documentos, agora) {
  const contar = (campo, intervalo) => documentos.filter((d) => dentro(d[campo], intervalo)).length

  // Mês atual até hoje × mesmo intervalo do mês anterior (comparação justa no meio do mês).
  const mesAtual = { start: startOfMonth(agora), end: agora }
  const mesAnteriorAteHoje = { start: startOfMonth(subMonths(agora, 1)), end: subMonths(agora, 1) }

  const janelaVencimento = { start: startOfDay(agora), end: endOfDay(fimDaJanelaDeVencimento(agora)) }

  const aguardando = documentos.filter((d) => STATUS_AGUARDANDO.includes(d.status)).sort(maisAntigoPrimeiro('recebidoEm'))
  const incompletas = documentos.filter((d) => d.status === 'inconsistente').sort(maisRecentePrimeiro('recebidoEm'))
  const vencendo = documentos.filter((d) => dentro(d.vencimento, janelaVencimento)).sort(maisAntigoPrimeiro('vencimento'))

  const recebidas = contar('recebidoEm', mesAtual)
  const processadas = contar('processadoEm', mesAtual)

  const indicadores = {
    recebidas: {
      valor: recebidas,
      variacao: variacaoPercentual(recebidas, contar('recebidoEm', mesAnteriorAteHoje)),
    },
    processadas: {
      valor: processadas,
      variacao: variacaoPercentual(processadas, contar('processadoEm', mesAnteriorAteHoje)),
    },
    pendentes: {
      valor: aguardando.length,
      variacao: variacaoPercentual(aguardando.length, COMPARATIVOS_SEMANA_ANTERIOR.pendentes),
    },
    vencimentoProximo: {
      valor: vencendo.length,
      variacao: variacaoPercentual(vencendo.length, COMPARATIVOS_SEMANA_ANTERIOR.vencimentoProximo),
    },
  }

  const processamentoMensal = Array.from({ length: MESES_NO_GRAFICO }, (_, indice) => {
    const mesesAtras = MESES_NO_GRAFICO - 1 - indice
    const referencia = subMonths(agora, mesesAtras)
    const intervalo = { start: startOfMonth(referencia), end: mesesAtras === 0 ? agora : endOfMonth(referencia) }
    return {
      chave: format(referencia, 'yyyy-MM'),
      rotulo: capitalizar(format(referencia, 'MMM', { locale: ptBR })),
      mesCompleto: format(referencia, "MMMM 'de' yyyy", { locale: ptBR }),
      recebidas: contar('recebidoEm', intervalo),
      processadas: contar('processadoEm', intervalo),
      parcial: mesesAtras === 0,
    }
  })

  const total = documentos.length
  const distribuicaoDepartamentos = {
    total,
    itens: DEPARTAMENTOS.map((departamento) => {
      const quantidade = documentos.filter((d) => d.departamento === departamento.sigla).length
      return { ...departamento, quantidade, percentual: total ? (quantidade / total) * 100 : 0 }
    }),
  }

  const ultimaAtividade = (d) => d.processadoEm ?? d.recebidoEm
  const atividadesRecentes = [...documentos]
    .sort((a, b) => ultimaAtividade(b).localeCompare(ultimaAtividade(a)))
    .slice(0, 8)

  const resumir = (lista) => ({ total: lista.length, itens: lista.slice(0, ITENS_POR_PENDENCIA) })

  return {
    geradoEm: agora.toISOString(),
    indicadores,
    processamentoMensal,
    distribuicaoDepartamentos,
    atividadesRecentes,
    pendencias: {
      aguardandoConferencia: resumir(aguardando),
      informacoesIncompletas: resumir(incompletas),
      vencimentoProximo: resumir(vencendo),
    },
  }
}
