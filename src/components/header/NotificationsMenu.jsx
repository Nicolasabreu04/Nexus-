import { Bell, BellOff, CalendarClock, CheckCheck, ClipboardCheck, FileWarning } from 'lucide-react'
import { useNavigate } from 'react-router'
import { useNotificacoes } from '../../hooks/useNotificacoes.js'
import { cn } from '../../utils/cn.js'
import { formatarTempoRelativo } from '../../utils/formatters.js'
import { Button } from '../ui/Button.jsx'
import { DropdownItem, DropdownMenu } from '../ui/DropdownMenu.jsx'
import { Skeleton } from '../ui/Skeleton.jsx'

const TIPOS = {
  vencimento: { icon: CalendarClock, classes: 'bg-warning-soft text-warning-fg' },
  conferencia: { icon: ClipboardCheck, classes: 'bg-primary-soft text-primary' },
  incompleta: { icon: FileWarning, classes: 'bg-danger-soft text-danger-fg' },
}

/**
 * Sino do header com contador de não lidas e painel de notificações.
 * As notificações vêm da situação real dos documentos; clicar abre a tela correspondente.
 */
export function NotificationsMenu() {
  const { itens, carregando, naoLidas, marcarComoLida, marcarTodasComoLidas } = useNotificacoes()
  const navigate = useNavigate()
  const contadorVisivel = naoLidas > 9 ? '9+' : String(naoLidas)

  return (
    <DropdownMenu
      className="w-[min(22rem,calc(100vw-2rem))] p-0"
      trigger={(props) => (
        <Button
          variant="ghost"
          size="icon"
          aria-label={naoLidas ? `Notificações ${contadorVisivel} não lidas` : 'Notificações'}
          className="relative"
          {...props}
        >
          <Bell />
          {naoLidas > 0 && (
            <span className="absolute -right-0.5 -top-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-danger px-1 text-[9px] font-semibold leading-none text-white ring-2 ring-surface">
              {contadorVisivel}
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

      {carregando && (
        <div className="space-y-2 p-3" aria-busy="true">
          <Skeleton className="h-12" />
          <Skeleton className="h-12" />
        </div>
      )}

      {!carregando && itens.length === 0 && (
        <div className="flex flex-col items-center px-6 py-8 text-center">
          <BellOff className="size-5 text-fg-subtle" aria-hidden="true" />
          <p className="mt-2 text-[13px] font-medium text-fg">Nenhuma pendência no momento</p>
          <p className="text-xs text-fg-muted">Avisos de conferência, inconsistências e vencimentos aparecem aqui.</p>
        </div>
      )}

      {itens.length > 0 && (
        <ul className="max-h-80 overflow-y-auto p-1">
          {itens.map((notificacao) => {
            const tipo = TIPOS[notificacao.tipo]
            const Icon = tipo.icon
            return (
              <li key={notificacao.id}>
                <DropdownItem
                  onSelect={() => {
                    marcarComoLida(notificacao.id)
                    navigate(notificacao.link)
                  }}
                >
                  <span className="flex w-full items-start gap-3 py-0.5">
                    <span className={cn('mt-0.5 grid size-8 shrink-0 place-items-center rounded-md', tipo.classes)}>
                      <Icon className="size-4" aria-hidden="true" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className={cn('block text-[13px] text-fg', notificacao.lida ? 'font-normal' : 'font-semibold')}>
                        {notificacao.titulo}
                      </span>
                      <span className="block truncate text-xs font-normal text-fg-muted">{notificacao.descricao}</span>
                      <span className="mt-0.5 block text-[11px] font-normal text-fg-subtle">
                        {formatarTempoRelativo(notificacao.criadaEm)}
                      </span>
                    </span>
                    {!notificacao.lida && <span className="mt-2 size-2 shrink-0 rounded-full bg-primary" aria-label="Não lida" />}
                  </span>
                </DropdownItem>
              </li>
            )
          })}
        </ul>
      )}
    </DropdownMenu>
  )
}
