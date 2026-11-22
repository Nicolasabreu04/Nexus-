import { useState } from 'react'
import { toast } from 'sonner'
import { ErroDeNegocio } from '../services/api/erros.js'
import { paginar } from '../utils/paginacao.js'
import { useFiltrosUrl } from './useFiltrosUrl.js'
import { useServico } from './useServico.js'

/** Filtros das telas de cadastro: pesquisa (?q=) e situação (?status=ativos|inativos). */
const FILTROS_CADASTRO = { q: '', status: '' }
const ITENS_POR_PAGINA = 10

/**
 * Estado comum das telas de cadastro (Filiais, Fornecedores):
 * listagem, pesquisa, filtro de situação, paginação, formulário de criação/edição,
 * painel de informações e ativação/desativação.
 *
 * @param {object} config
 * @param {() => Promise<object[]>} config.listar
 * @param {(dados) => Promise<object>} config.criar
 * @param {(id, dados) => Promise<object>} config.atualizar
 * @param {(id, ativo: boolean) => Promise<void>} config.alterarStatus
 * @param {string[]} config.colecoes          Coleções que, ao mudar, recarregam a lista.
 * @param {string} config.campoAtivo           'ativa' (filial) ou 'ativo' (fornecedor)
 * @param {(item) => string[]} config.textosBusca  Textos pesquisáveis de cada item.
 * @param {(item) => string} config.descrever      Nome curto para mensagens (ex.: "a filial SSA").
 */
export function useCadastro({ listar, colecoes, criar, atualizar, alterarStatus, campoAtivo, textosBusca, descrever }) {
  const lista = useServico(listar, { recarregarQuando: colecoes })
  const { filtros, ativos, params, definir, limpar } = useFiltrosUrl(FILTROS_CADASTRO)

  /** Formulário: null = fechado; { item: null } = criação; { item } = edição. */
  const [formulario, setFormulario] = useState(null)
  const [salvando, setSalvando] = useState(false)
  const [detalhes, setDetalhes] = useState(null)
  const [alvoStatus, setAlvoStatus] = useState(null)
  const [alterandoStatus, setAlterandoStatus] = useState(false)

  const todos = lista.dados ?? []
  const termo = filtros.q.trim().toLowerCase()
  const filtrados = todos.filter(
    (item) =>
      (!termo || textosBusca(item).some((texto) => texto?.toLowerCase().includes(termo))) &&
      (!filtros.status || (filtros.status === 'ativos') === item[campoAtivo]),
  )
  const paginaAtual = paginar(filtrados, Number(params.get('pagina')), ITENS_POR_PAGINA)

  /** Usado pelo formulário: erros de negócio sobem para ele exibir junto do campo. */
  async function salvar(dados) {
    const editando = formulario?.item
    setSalvando(true)
    try {
      const salvo = editando ? await atualizar(editando.id, dados) : await criar(dados)
      toast.success(editando ? 'Alterações salvas' : 'Cadastro concluído', { description: descrever(salvo) })
      setFormulario(null)
      lista.recarregar()
    } finally {
      setSalvando(false)
    }
  }

  async function confirmarAlteracaoStatus() {
    const item = alvoStatus
    setAlterandoStatus(true)
    try {
      await alterarStatus(item.id, !item[campoAtivo])
      toast.success(item[campoAtivo] ? 'Cadastro desativado' : 'Cadastro reativado', { description: descrever(item) })
      setAlvoStatus(null)
      lista.recarregar()
    } catch (erro) {
      toast.error('Não foi possível alterar a situação', {
        description: erro instanceof ErroDeNegocio ? erro.message : 'Tente novamente em instantes.',
      })
    } finally {
      setAlterandoStatus(false)
    }
  }

  return {
    carregado: lista.dados !== null,
    carregando: lista.carregando,
    erro: lista.erro,
    recarregar: lista.recarregar,
    todos,
    filtrados,
    paginaAtual,
    porPagina: ITENS_POR_PAGINA,
    filtros,
    filtrosAtivos: ativos,
    definirFiltros: definir,
    limparFiltros: limpar,
    mudarPagina: (pagina) => definir({ pagina: pagina > 1 ? pagina : '' }),

    formulario,
    salvando,
    abrirCriacao: (valoresIniciais = null) => setFormulario({ item: null, valoresIniciais }),
    abrirEdicao: (item) => setFormulario({ item }),
    fecharFormulario: () => !salvando && setFormulario(null),
    salvar,

    detalhes,
    abrirDetalhes: setDetalhes,
    fecharDetalhes: () => setDetalhes(null),

    alvoStatus,
    alterandoStatus,
    pedirAlteracaoStatus: setAlvoStatus,
    cancelarAlteracaoStatus: () => !alterandoStatus && setAlvoStatus(null),
    confirmarAlteracaoStatus,
  }
}
