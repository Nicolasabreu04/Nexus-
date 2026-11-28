/**
 * Sessão de login no modo servidor: token de acesso + dados do usuário.
 *
 * Fica no localStorage para continuar valendo ao recarregar a página ou abrir outra
 * aba (até expirar no servidor, em 10 horas). O token sozinho não revela a senha, e
 * sair do sistema o invalida no servidor.
 */

const CHAVE = 'nexus-nf:sessao'

/** Disparado quando o servidor recusa o token (sessão expirada, usuário desativado…). */
export const EVENTO_SESSAO_ENCERRADA = 'nexus-nf:sessao-encerrada'

export function lerSessao() {
  try {
    const sessao = JSON.parse(localStorage.getItem(CHAVE) ?? 'null')
    if (!sessao?.token || new Date(sessao.expiraEm) <= new Date()) return null
    return sessao
  } catch {
    return null
  }
}

export function salvarSessao(sessao) {
  try {
    localStorage.setItem(CHAVE, JSON.stringify(sessao))
  } catch {
    // Sem armazenamento: a sessão vale até fechar a página.
  }
}

export function apagarSessao() {
  try {
    localStorage.removeItem(CHAVE)
  } catch {
    // Nada a apagar.
  }
}

/** Avisa a interface (AuthProvider) de que é preciso entrar de novo. */
export function encerrarSessaoLocal(motivo) {
  apagarSessao()
  window.dispatchEvent(new CustomEvent(EVENTO_SESSAO_ENCERRADA, { detail: { motivo } }))
}
