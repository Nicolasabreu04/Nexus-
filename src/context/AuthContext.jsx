import { useCallback, useMemo } from 'react'
import { USUARIO_DEMO } from '../mocks/usuario.js'
import { AuthContext } from './auth-context.js'

/**
 * Usuário autenticado.
 * Nesta fase o usuário é fictício e não há login. Quando o backend existir,
 * este provider passará a consultar a API (ex.: GET /auth/me, POST /auth/logout)
 * sem alterar os componentes que usam useAuth().
 */
export function AuthProvider({ children }) {
  const sair = useCallback(async () => {
    // Futuro: await api.post('/auth/logout') e redirecionar para /login.
  }, [])

  const value = useMemo(() => ({ usuario: USUARIO_DEMO, sair }), [sair])

  return <AuthContext value={value}>{children}</AuthContext>
}
