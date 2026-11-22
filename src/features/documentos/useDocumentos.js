import { useFiltrosUrl } from '../../hooks/useFiltrosUrl.js'
import { useServico } from '../../hooks/useServico.js'
import { listarDocumentos } from '../../services/documentosService.js'
import { listarFiliais } from '../../services/filiaisService.js'
import { listarFornecedores } from '../../services/fornecedoresService.js'
import { TAMANHOS_PAGINA, paginar } from '../../utils/paginacao.js'
import { FILTROS_PADRAO, ORDENACOES, filtrarDocumentos, ordenarDocumentos } from './filtrosDocumentos.js'

/** Valores distintos de um campo, em ordem alfabética. */
const distintos = (lista, campo) => [...new Set(lista.map((item) => item[campo]).filter(Boolean))].sort()

/**
 * Estado da tela Documentos: carregamento, filtros (na URL), ordenação, paginação
 * e o documento aberto no painel de detalhes (?doc=id&aba=informacoes).
 */
export function useDocumentos() {
  const documentos = useServico(listarDocumentos)
  const filiais = useServico(listarFiliais)
  const fornecedores = useServico(listarFornecedores)
  const { filtros, ativos, params, definir, limpar } = useFiltrosUrl(FILTROS_PADRAO)

  const ordem = ORDENACOES.some((o) => o.valor === params.get('ordem')) ? params.get('ordem') : 'recentes'
  const porPaginaUrl = Number(params.get('porPagina'))
  const porPagina = TAMANHOS_PAGINA.includes(porPaginaUrl) ? porPaginaUrl : TAMANHOS_PAGINA[0]

  const todos = documentos.dados ?? []
  const filtrados = ordenarDocumentos(filtrarDocumentos(todos, filtros), ordem)
  const paginaAtual = paginar(filtrados, Number(params.get('pagina')), porPagina)

  // --- Opções dos filtros: cadastros + valores presentes nos documentos ----------
  const cadastroFilial = (sigla) => filiais.dados?.find((f) => f.sigla === sigla)
  const cadastroFornecedor = (nomePadronizado) => fornecedores.dados?.find((f) => f.nomePadronizado === nomePadronizado)

  const opcoes = {
    filiais: [...new Set([...(filiais.dados ?? []).map((f) => f.sigla), ...distintos(todos, 'filial')])].map((sigla) => ({
      valor: sigla,
      rotulo: cadastroFilial(sigla) ? `${sigla} — ${cadastroFilial(sigla).nome}` : sigla,
    })),
    fornecedores: distintos(todos, 'fornecedor').map((nome) => ({
      valor: nome,
      rotulo: cadastroFornecedor(nome)?.nome ?? nome,
    })),
  }

  // --- Painel de detalhes ---------------------------------------------------------
  const documentoAberto = todos.find((d) => d.id === params.get('doc')) ?? null
  const abaAberta = params.get('aba') === 'informacoes' ? 'informacoes' : 'detalhes'

  return {
    carregando: documentos.carregando,
    erro: documentos.erro,
    recarregar: documentos.recarregar,
    carregado: documentos.dados !== null,
    total: todos.length,
    filtrados,
    paginaAtual,
    porPagina,
    ordem,
    filtros,
    filtrosAtivos: ativos,
    opcoes,
    cadastroFilial,
    cadastroFornecedor,
    documentoAberto,
    abaAberta,
    definirFiltros: definir,
    limparFiltros: limpar,
    mudarOrdem: (valor) => definir({ ordem: valor === 'recentes' ? '' : valor, pagina: '' }),
    mudarPagina: (pagina) => definir({ pagina: pagina > 1 ? pagina : '' }),
    mudarPorPagina: (valor) => definir({ porPagina: valor === TAMANHOS_PAGINA[0] ? '' : valor, pagina: '' }),
    abrirDocumento: (id, aba = 'detalhes') => definir({ doc: id, aba: aba === 'informacoes' ? aba : '' }),
    trocarAba: (aba) => definir({ aba: aba === 'informacoes' ? aba : '' }),
    fecharDocumento: () => definir({ doc: '', aba: '' }),
  }
}
