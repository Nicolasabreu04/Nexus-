import { createContext, useContext, useEffect, useRef, useState } from 'react'
import { cn } from '../../utils/cn.js'

const DropdownContext = createContext({ close: () => {} })

/**
 * Menu suspenso. Fecha ao clicar fora, ao pressionar Esc ou ao escolher um item.
 *
 * @param {(props: object) => import('react').ReactNode} trigger
 *   Recebe as props a serem espalhadas no botão que abre o menu.
 * @param {'start'|'end'} align  Alinhamento do painel em relação ao botão.
 */
export function DropdownMenu({ trigger, align = 'end', className, children }) {
  const [open, setOpen] = useState(false)
  const rootRef = useRef(null)
  const triggerRef = useRef(null)

  useEffect(() => {
    if (!open) return

    function onPointerDown(event) {
      if (!rootRef.current?.contains(event.target)) setOpen(false)
    }
    function onKeyDown(event) {
      if (event.key === 'Escape') {
        setOpen(false)
        triggerRef.current?.focus()
      }
    }

    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [open])

  return (
    <DropdownContext value={{ close: () => setOpen(false) }}>
      <div ref={rootRef} className="relative">
        {trigger({
          ref: triggerRef,
          onClick: () => setOpen((value) => !value),
          'aria-expanded': open,
          'aria-haspopup': 'menu',
        })}
        {open && (
          <div
            role="menu"
            className={cn(
              'absolute top-full z-40 mt-2 min-w-56 rounded-lg border border-line bg-surface p-1 shadow-overlay animate-fade-in',
              align === 'end' ? 'right-0' : 'left-0',
              className,
            )}
          >
            {children}
          </div>
        )}
      </div>
    </DropdownContext>
  )
}

/** Item clicável do menu. `danger` destaca ações destrutivas (ex.: Sair). */
export function DropdownItem({ icon: Icon, onSelect, danger = false, children }) {
  const { close } = useContext(DropdownContext)

  return (
    <button
      type="button"
      role="menuitem"
      onClick={() => {
        close()
        onSelect?.()
      }}
      className={cn(
        'flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-left text-[13px] font-medium transition-colors',
        'focus-visible:bg-surface-muted focus-visible:outline-none',
        danger ? 'text-danger-fg hover:bg-danger-soft' : 'text-fg hover:bg-surface-muted',
      )}
    >
      {Icon && <Icon className={cn('size-4 shrink-0', !danger && 'text-fg-muted')} aria-hidden="true" />}
      {children}
    </button>
  )
}

export function DropdownSeparator() {
  return <div role="separator" className="-mx-1 my-1 h-px bg-line" />
}
