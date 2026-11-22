import { useContext } from 'react'
import { PreferenciasContext } from '../context/preferencias-context.js'

/** Preferências de interface (nome do sistema, formato de data). */
export function usePreferencias() {
  const contexto = useContext(PreferenciasContext)
  if (!contexto) throw new Error('usePreferencias deve ser usado dentro de <PreferenciasProvider>.')
  return contexto
}
