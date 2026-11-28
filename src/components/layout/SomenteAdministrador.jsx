import { ShieldX } from 'lucide-react'
import { useAuth } from '../../hooks/useAuth.js'
import { EmptyState } from '../ui/EmptyState.jsx'

/**
 * Página exclusiva do administrador. A proteção de verdade é a do servidor (403);
 * aqui só evitamos mostrar uma tela que daria erro em cada ação.
 */
export function SomenteAdministrador({ children }) {
  const { administrador } = useAuth()
  if (administrador) return children
  return (
    <EmptyState
      icon={ShieldX}
      title="Acesso restrito ao administrador"
      description="Peça ao administrador do sistema caso precise desta função."
    />
  )
}
