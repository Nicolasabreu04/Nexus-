import { obterResumoDashboard } from '../services/dashboardService.js'
import { useServico } from './useServico.js'

/** Dados da Visão Geral: indicadores, gráficos, atividades e pendências. */
export function useDashboard() {
  return useServico(obterResumoDashboard, { recarregarQuando: ['documentos'] })
}
