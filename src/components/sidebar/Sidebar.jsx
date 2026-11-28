import { useEffect } from 'react'
import { X } from 'lucide-react'
import { useAuth } from '../../hooks/useAuth.js'
import { useServico } from '../../hooks/useServico.js'
import { useSidebar } from '../../hooks/useSidebar.js'
import { NAV_GRUPOS, itemVisivel } from '../../routes/navigation.js'
import { contarDocumentosEmAberto } from '../../services/documentosService.js'
import { cn } from '../../utils/cn.js'
import { Logo } from '../brand/Logo.jsx'
import { Button } from '../ui/Button.jsx'
import { SidebarItem } from './SidebarItem.jsx'
import { UserCard } from './UserCard.jsx'

function SidebarContent({ collapsed, onNavigate, onClose, onLogout }) {
  const emAberto = useServico(contarDocumentosEmAberto, { recarregarQuando: ['documentos'] })
  const contadores = { documentosEmAberto: emAberto.dados }
  const acesso = useAuth()
  const grupos = NAV_GRUPOS.map((grupo) => ({ ...grupo, itens: grupo.itens.filter((i) => itemVisivel(i, acesso)) }))

  return (
    <>
      <div className={cn('flex h-14 shrink-0 items-center border-b border-line px-4', collapsed && 'justify-center px-0')}>
        <Logo collapsed={collapsed} />
        {onClose && (
          <Button variant="ghost" size="icon" onClick={onClose} aria-label="Fechar menu" className="ml-auto">
            <X />
          </Button>
        )}
      </div>

      <nav aria-label="Menu principal" className="flex-1 space-y-5 overflow-y-auto overflow-x-hidden px-3 py-4">
        {grupos.map((grupo, index) => (
          <div key={grupo.titulo}>
            {collapsed ? (
              index > 0 && <div className="mx-auto mb-3 h-px w-6 bg-line" aria-hidden="true" />
            ) : (
              <p className="mb-1.5 px-2.5 text-[11px] font-medium uppercase tracking-wider text-fg-subtle">
                {grupo.titulo}
              </p>
            )}
            <ul className="space-y-0.5">
              {grupo.itens.map((item) => (
                <li key={item.to}>
                  <SidebarItem
                    item={item}
                    collapsed={collapsed}
                    onNavigate={onNavigate}
                    contador={item.contador ? contadores[item.contador] : null}
                  />
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>

      <UserCard collapsed={collapsed} onLogout={onLogout} />
    </>
  )
}

/**
 * Menu lateral.
 * - Desktop/tablet: fixo à esquerda, expandido (240px) ou recolhido (64px).
 * - Celular: drawer sobreposto, aberto pelo botão do header.
 */
export function Sidebar({ onLogout }) {
  const { isMobile, collapsed, mobileOpen, closeMobile } = useSidebar()

  useEffect(() => {
    if (!mobileOpen) return
    const onKeyDown = (event) => event.key === 'Escape' && closeMobile()
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [mobileOpen, closeMobile])

  if (isMobile) {
    return (
      <>
        {mobileOpen && (
          <div className="fixed inset-0 z-40 bg-black/40 animate-fade-in" onClick={closeMobile} aria-hidden="true" />
        )}
        <aside
          inert={!mobileOpen}
          className={cn(
            'fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-line bg-surface shadow-overlay',
            'transition-transform duration-200 ease-out',
            mobileOpen ? 'translate-x-0' : '-translate-x-full',
          )}
        >
          <SidebarContent
            collapsed={false}
            onNavigate={closeMobile}
            onClose={closeMobile}
            onLogout={() => {
              closeMobile()
              onLogout()
            }}
          />
        </aside>
      </>
    )
  }

  return (
    <aside
      className={cn(
        'sticky top-0 flex h-screen shrink-0 flex-col border-r border-line bg-surface',
        'transition-[width] duration-200 ease-out',
        collapsed ? 'w-16' : 'w-60',
      )}
    >
      <SidebarContent collapsed={collapsed} onLogout={onLogout} />
    </aside>
  )
}
