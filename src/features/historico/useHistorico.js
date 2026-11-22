import { useFiltrosUrl } from '../../hooks/useFiltrosUrl.js'
import { useServico } from '../../hooks/useServico.js'
import { listarFiliais } from '../../services/filiaisService.js'
import { listarEventos } from '../../services/historicoService.js'
import { FILTROS_HISTORICO, agruparPorDia, filtrarEventos, resumirEventos } from './filtrosHistorico.js'

/** Estado da tela Histórico de Processamento: eventos, filtros (na URL), resumo e grupos por dia. */
export function useHistorico() {
  const eventos = useServico(listarEventos, { recarregarQuando: ['historico'] })
  const filiais = useServico(listarFiliais, { recarregarQuando: ['filiais'] })
  const { filtros, ativos, params, definir, limpar } = useFiltrosUrl(FILTROS_HISTORICO)

  const todos = eventos.dados ?? []
  const filtrados = filtrarEventos(todos, filtros)

  const siglas = [...new Set([...(filiais.dados ?? []).map((f) => f.sigla), ...todos.map((e) => e.filial)])]
  const opcoesFiliais = siglas.map((sigla) => {
    const cadastro = filiais.dados?.find((f) => f.sigla === sigla)
    return { valor: sigla, rotulo: cadastro ? `${sigla} — ${cadastro.nome}` : sigla }
  })

  return {
    carregado: eventos.dados !== null,
    carregando: eventos.carregando,
    erro: eventos.erro,
    recarregar: eventos.recarregar,
    total: todos.length,
    filtrados,
    resumo: resumirEventos(filtrados),
    grupos: agruparPorDia(filtrados),
    filtros,
    filtrosAtivos: ativos,
    /** Muda sempre que os filtros mudam: reinicia o "carregar mais" da linha do tempo. */
    chaveFiltros: params.toString(),
    opcoesFiliais,
    definirFiltros: definir,
    limparFiltros: limpar,
  }
}
