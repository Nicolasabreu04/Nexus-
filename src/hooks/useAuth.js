import { useContext } from 'react'
import { AuthContext } from '../context/auth-context.js'

/** @returns {{ usuario: { id: string, nome: string, cargo: string, email: string }, sair: () => Promise<void> }} */
export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth deve ser usado dentro de <AuthProvider>.')
  }
  return context
}
