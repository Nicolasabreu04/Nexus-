import { useCallback, useMemo, useState } from 'react'
import { useMediaQuery } from '../hooks/useMediaQuery.js'
import { SIDEBAR_STORAGE_KEY, SidebarContext } from './sidebar-context.js'

/** Abaixo deste ponto a sidebar vira um menu sobreposto (drawer). */
const MOBILE_QUERY = '(max-width: 767px)'
/** Sem preferência salva, telas menores que isso começam com a sidebar recolhida (tablet/notebook pequeno). */
const LARGURA_EXPANDIDA_PADRAO = 1280

function lerPreferencia() {
  try {
    const salvo = localStorage.getItem(SIDEBAR_STORAGE_KEY)
    if (salvo !== null) return salvo === 'true'
  } catch {
    // Armazenamento indisponível: usa o padrão pela largura da tela.
  }
  return window.innerWidth < LARGURA_EXPANDIDA_PADRAO
}

/**
 * Estado da sidebar:
 * - desktop/tablet: expandida ou recolhida (apenas ícones), com preferência salva;
 * - celular: oculta, aberta como drawer pelo botão do header.
 */
export function SidebarProvider({ children }) {
  const isMobile = useMediaQuery(MOBILE_QUERY)
  const [collapsed, setCollapsed] = useState(lerPreferencia)
  const [mobileOpen, setMobileOpen] = useState(false)

  const toggle = useCallback(() => {
    if (isMobile) {
      setMobileOpen((open) => !open)
      return
    }
    const next = !collapsed
    setCollapsed(next)
    try {
      localStorage.setItem(SIDEBAR_STORAGE_KEY, String(next))
    } catch {
      // Sem persistência: a preferência vale só nesta sessão.
    }
  }, [isMobile, collapsed])

  const closeMobile = useCallback(() => setMobileOpen(false), [])

  const value = useMemo(
    () => ({
      isMobile,
      collapsed: isMobile ? false : collapsed,
      mobileOpen: isMobile && mobileOpen,
      toggle,
      closeMobile,
    }),
    [isMobile, collapsed, mobileOpen, toggle, closeMobile],
  )

  return <SidebarContext value={value}>{children}</SidebarContext>
}
