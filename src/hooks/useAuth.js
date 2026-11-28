import { useContext } from 'react'
import { AuthContext } from '../context/auth-context.js'

/**
 * @returns {{
 *   modoServidor: boolean, autenticado: boolean, administrador: boolean,
 *   usuario: { id: string, nome: string, cargo: string, email: string, perfil: string, deveTrocarSenha: boolean } | null,
 *   motivoSaida: string | null,
 *   entrar: (email: string, senha: string) => Promise<object>,
 *   sair: () => Promise<void>,
 *   trocarSenha: (senhaAtual: string, novaSenha: string) => Promise<void>,
 * }}
 */
export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth deve ser usado dentro de <AuthProvider>.')
  }
  return context
}
