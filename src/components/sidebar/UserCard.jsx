import { LogOut } from 'lucide-react'
import { useAuth } from '../../hooks/useAuth.js'
import { cn } from '../../utils/cn.js'
import { Avatar } from '../ui/Avatar.jsx'
import { Button } from '../ui/Button.jsx'
import { Tooltip } from '../ui/Tooltip.jsx'

/** Rodapé da sidebar: usuário logado e ação de sair. */
export function UserCard({ collapsed, onLogout }) {
  const { usuario } = useAuth()

  return (
    <div className="border-t border-line p-3">
      <div className={cn('flex items-center gap-2.5', collapsed && 'flex-col gap-2')}>
        <Tooltip content={`${usuario.nome} · ${usuario.cargo}`} disabled={!collapsed}>
          <Avatar nome={usuario.nome} />
        </Tooltip>

        {!collapsed && (
          <div className="min-w-0 flex-1">
            <p className="truncate text-[13px] font-medium text-fg">{usuario.nome}</p>
            <p className="truncate text-xs text-fg-muted">{usuario.cargo}</p>
          </div>
        )}

        <Tooltip content="Sair">
          <Button variant="ghost" size="icon" onClick={onLogout} aria-label="Sair">
            <LogOut />
          </Button>
        </Tooltip>
      </div>
    </div>
  )
}
