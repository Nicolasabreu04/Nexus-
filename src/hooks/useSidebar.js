import { useContext } from 'react'
import { SidebarContext } from '../context/sidebar-context.js'

/**
 * @returns {{ isMobile: boolean, collapsed: boolean, mobileOpen: boolean,
 *             toggle: () => void, closeMobile: () => void }}
 */
export function useSidebar() {
  const context = useContext(SidebarContext)
  if (!context) {
    throw new Error('useSidebar deve ser usado dentro de <SidebarProvider>.')
  }
  return context
}
