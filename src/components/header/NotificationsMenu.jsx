import { Bell, CalendarClock, CheckCheck, ClipboardCheck, FileWarning } from 'lucide-react'
import { useNotificacoes } from '../../hooks/useNotificacoes.js'
import { cn } from '../../utils/cn.js'
import { formatarTempoRelativo } from '../../utils/formatters.js'
import { Button } from '../ui/Button.jsx'
import { DropdownMenu } from '../ui/DropdownMenu.jsx'

const TIPOS = {
  vencimento: { icon: CalendarClock, classes: 'bg-warning-soft text-warning-fg' },
  conferencia: { icon: ClipboardCheck, classes: 'bg-primary-soft text-primary' },
  incompleta: { icon: FileWarning, classes: 'bg-danger-soft text-danger-fg' },
}

/** Sino do header com contador de não lidas e painel de notificações. */
export function NotificationsMenu() {
  const { itens, naoLidas, marcarComoLida, marcarTodasComoLidas } = useNotificacoes()

  return (
    <DropdownMenu
      className="w-[min(22rem,calc(100vw-2rem))] p-0"
      trigger={(props) => (
        <Button
          variant="ghost"
          size="icon"
          aria-label={naoLidas ? `Notificações (${naoLidas} não lidas)` : 'Notificações'}
          className="relative"
          {...props}
        >
          <Bell />
          {naoLidas > 0 && (
            <span className="absolute right-1 top-1 grid min-w-4 place-items-center rounded-full bg-danger px-1 text-[10px] font-semibold leading-4 text-white ring-2 ring-surface">
              {naoLidas}
            </span>
          )}
        </Button>
      )}
    >
      <div className="flex items-center justify-between border-b border-line px-4 py-3">
        <p className="text-sm font-semibold text-fg">Notificações</p>
        {naoLidas > 0 && (
          <button
            type="button"
            onClick={marcarTodasComoLidas}
            className="flex items-center gap-1 text-xs font-medium text-primary hover:underline"
          >
            <CheckCheck className="size-3.5" aria-hidden="true" />
            Marcar todas como lidas
          </button>
        )}
      </div>

      <ul className="max-h-80 overflow-y-auto p-1">
        {itens.map((notificacao) => {
          const tipo = TIPOS[notificacao.tipo]
          const Icon = tipo.icon
          return (
            <li key={notificacao.id}>
              <button
                type="button"
                role="menuitem"
                onClick={() => marcarComoLida(notificacao.id)}
                className="flex w-full items-start gap-3 rounded-md px-3 py-2.5 text-left transition-colors hover:bg-surface-muted focus-visible:bg-surface-muted focus-visible:outline-none"
              >
                <span className={cn('mt-0.5 grid size-8 shrink-0 place-items-center rounded-md', tipo.classes)}>
                  <Icon className="size-4" aria-hidden="true" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className={cn('block text-[13px] text-fg', !notificacao.lida && 'font-semibold')}>
                    {notificacao.titulo}
                  </span>
                  <span className="block truncate text-xs text-fg-muted">{notificacao.descricao}</span>
                  <span className="mt-0.5 block text-[11px] text-fg-subtle">
                    {formatarTempoRelativo(notificacao.criadaEm)}
                  </span>
                </span>
                {!notificacao.lida && (
                  <span className="mt-2 size-2 shrink-0 rounded-full bg-primary" aria-label="Não lida" />
                )}
              </button>
            </li>
          )
        })}
      </ul>
    </DropdownMenu>
  )
}
