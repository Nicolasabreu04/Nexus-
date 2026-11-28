import { Menu, PanelLeftClose, PanelLeftOpen } from 'lucide-react'
import { useLocation } from 'react-router'
import { usePageMeta } from '../../hooks/usePageMeta.js'
import { useSidebar } from '../../hooks/useSidebar.js'
import { Button } from '../ui/Button.jsx'
import { Tooltip } from '../ui/Tooltip.jsx'
import { Breadcrumb } from './Breadcrumb.jsx'
import { HeaderSearch } from './HeaderSearch.jsx'
import { NotificationsMenu } from './NotificationsMenu.jsx'
import { UserMenu } from './UserMenu.jsx'

/** Barra superior: menu, trilha/título, pesquisa (quando a página tem), notificações e usuário. */
export function Header({ onLogout, onTrocarSenha }) {
  const { isMobile, collapsed, toggle } = useSidebar()
  const { busca } = usePageMeta()
  const { pathname } = useLocation()

  const rotuloMenu = isMobile ? 'Abrir menu' : collapsed ? 'Expandir menu' : 'Recolher menu'
  const IconeMenu = isMobile ? Menu : collapsed ? PanelLeftOpen : PanelLeftClose

  return (
    <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center gap-3 border-b border-line bg-surface/85 px-4 backdrop-blur sm:px-6">
      <Tooltip content={rotuloMenu} side="bottom">
        <Button variant="ghost" size="icon" onClick={toggle} aria-label={rotuloMenu} className="-ml-1.5">
          <IconeMenu />
        </Button>
      </Tooltip>
      <span className="hidden h-5 w-px bg-line sm:block" aria-hidden="true" />

      <Breadcrumb className="flex-1" />

      <div className="flex items-center gap-1.5 sm:gap-2">
        {busca && <HeaderSearch key={pathname} placeholder={busca} className="hidden w-56 md:block lg:w-72" />}
        <NotificationsMenu />
        <span className="mx-1 hidden h-5 w-px bg-line sm:block" aria-hidden="true" />
        <UserMenu onLogout={onLogout} onTrocarSenha={onTrocarSenha} />
      </div>
    </header>
  )
}
