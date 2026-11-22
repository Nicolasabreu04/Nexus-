import { NavLink } from 'react-router'
import { cn } from '../../utils/cn.js'
import { Tooltip } from '../ui/Tooltip.jsx'

/**
 * Link do menu lateral com destaque para a página ativa.
 * @param {number|null} contador  Itens que exigem atenção (ex.: documentos em aberto).
 */
export function SidebarItem({ item, collapsed, onNavigate, contador = null }) {
  const Icon = item.icon
  const temContador = contador > 0
  const rotulo = temContador ? `${item.label} (${contador} exigem ação)` : item.label

  return (
    <Tooltip content={rotulo} disabled={!collapsed}>
      <NavLink
        to={item.to}
        end={item.end}
        onClick={onNavigate}
        aria-label={collapsed || temContador ? rotulo : undefined}
        className={({ isActive }) =>
          cn(
            'group relative flex h-9 items-center gap-3 rounded-md px-2.5 text-[13px] font-medium',
            'transition-colors duration-150',
            'focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-primary',
            collapsed && 'justify-center px-0',
            isActive ? 'bg-brand/7 text-brand' : 'text-fg-muted hover:bg-surface-muted hover:text-fg',
          )
        }
      >
        {({ isActive }) => (
          <>
            {isActive && (
              <span className="absolute inset-y-2 -left-3 w-0.5 rounded-r-full bg-primary" aria-hidden="true" />
            )}
            <Icon
              className={cn(
                'size-[18px] shrink-0 transition-colors',
                isActive ? 'text-primary' : 'text-fg-subtle group-hover:text-fg-muted',
              )}
              aria-hidden="true"
            />
            {!collapsed && <span className="truncate">{item.label}</span>}
            {temContador &&
              (collapsed ? (
                <span className="absolute right-2.5 top-1.5 size-2 rounded-full bg-warning ring-2 ring-surface" aria-hidden="true" />
              ) : (
                <span
                  className="ml-auto rounded-full bg-warning-soft px-1.5 text-[11px] font-semibold tabular-nums text-warning-fg ring-1 ring-inset ring-warning/25"
                  aria-hidden="true"
                >
                  {contador}
                </span>
              ))}
          </>
        )}
      </NavLink>
    </Tooltip>
  )
}
