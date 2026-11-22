/**
 * "Banco" demonstrativo no localStorage.
 *
 * Usado APENAS pelos serviços (src/services/*Service.js). Quando o backend FastAPI
 * existir, cada serviço passa a chamar a API e este arquivo deixa de ser usado —
 * os componentes e hooks não mudam.
 */

const PREFIXO = 'nexus-nf:db:'
/** Incrementar quando o formato dos dados mudar: força a recriação dos dados demonstrativos. */
const VERSAO_DADOS = 1

/**
 * Lê uma coleção. Se não existir (primeiro acesso) ou estiver em versão antiga,
 * cria a partir da função `gerarDadosIniciais` e salva.
 */
export function lerColecao(nome, gerarDadosIniciais) {
  try {
    const bruto = localStorage.getItem(PREFIXO + nome)
    if (bruto) {
      const { versao, dados } = JSON.parse(bruto)
      if (versao === VERSAO_DADOS) return dados
    }
  } catch {
    // Conteúdo corrompido ou armazenamento indisponível: recria abaixo.
  }

  const dados = gerarDadosIniciais()
  salvarColecao(nome, dados)
  return dados
}

export function salvarColecao(nome, dados) {
  try {
    localStorage.setItem(PREFIXO + nome, JSON.stringify({ versao: VERSAO_DADOS, dados }))
  } catch {
    // Sem persistência (ex.: navegação privada): os dados valem só nesta sessão.
  }
}

/** Simula o tempo de resposta de uma API real (250–400 ms). */
export function simularLatencia(base = 250) {
  return new Promise((resolve) => setTimeout(resolve, base + Math.random() * 150))
}
