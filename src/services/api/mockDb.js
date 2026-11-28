/**
 * "Banco" demonstrativo no localStorage.
 *
 * Usado APENAS pelos serviços (src/services/*Service.js), no modo offline. No modo
 * servidor (VITE_API_URL definido), os serviços chamam a API e este arquivo só
 * repassa o aviso de "dados alterados" para as telas recarregarem.
 */

const PREFIXO = 'nexus-nf:db:'
/** Incrementar quando o formato dos dados mudar: força a recriação dos dados demonstrativos. */
const VERSAO_DADOS = 1

/**
 * Evento disparado sempre que uma coleção muda (detail: { colecoes: string[] }).
 * As telas abertas escutam e recarregam o que exibem — inclusive em outras abas,
 * via o evento 'storage' do navegador (ver hooks/useDadosAlterados.js).
 * Modo servidor: as notificações também são atualizadas a cada minuto (useNotificacoes).
 */
export const EVENTO_DADOS_ALTERADOS = 'nexus-nf:dados-alterados'

/** Nome da coleção a partir da chave do localStorage (ou null se não for do sistema). */
export const colecaoDaChave = (chave) => (chave?.startsWith(PREFIXO) ? chave.slice(PREFIXO.length) : null)

/** Avisa as telas abertas de que coleções mudaram (também usado pelo modo servidor, após gravar na API). */
export function avisarAlteracao(colecoes) {
  if (typeof window === 'undefined' || colecoes.length === 0) return
  window.dispatchEvent(new CustomEvent(EVENTO_DADOS_ALTERADOS, { detail: { colecoes } }))
}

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
  salvarColecao(nome, dados, { avisar: false })
  return dados
}

/** Grava a coleção e avisa as telas abertas (exceto na criação dos dados iniciais). */
export function salvarColecao(nome, dados, { avisar = true } = {}) {
  try {
    localStorage.setItem(PREFIXO + nome, JSON.stringify({ versao: VERSAO_DADOS, dados }))
  } catch {
    // Sem persistência (ex.: navegação privada): os dados valem só nesta sessão.
  }
  if (avisar) avisarAlteracao([nome])
}

/** Nomes das coleções gravadas no navegador. */
export function listarColecoesGravadas() {
  try {
    return Array.from({ length: localStorage.length }, (_, i) => localStorage.key(i))
      .filter((chave) => chave?.startsWith(PREFIXO))
      .map((chave) => chave.slice(PREFIXO.length))
  } catch {
    return []
  }
}

/** Espaço ocupado pelas coleções, em bytes (texto UTF-16: 2 bytes por caractere). */
export function medirArmazenamento() {
  try {
    return listarColecoesGravadas().reduce((total, nome) => total + (localStorage.getItem(PREFIXO + nome)?.length ?? 0) * 2, 0)
  } catch {
    return 0
  }
}

/** Apaga todas as coleções: na próxima leitura, os dados demonstrativos são recriados. */
export function apagarColecoes() {
  const nomes = listarColecoesGravadas()
  for (const nome of nomes) {
    try {
      localStorage.removeItem(PREFIXO + nome)
    } catch {
      // Sem acesso ao armazenamento: nada a apagar.
    }
  }
  avisarAlteracao(nomes)
}

/** Simula o tempo de resposta de uma API real (250–400 ms). */
export function simularLatencia(base = 250) {
  return new Promise((resolve) => setTimeout(resolve, base + Math.random() * 150))
}
