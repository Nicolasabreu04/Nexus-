import { createContext, useContext, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { cn } from '../../utils/cn.js'

const DropdownContext = createContext({ close: () => {} })

/** Posição fixa do painel flutuante: abre para cima quando o botão está na parte de baixo da tela. */
function calcularPosicao(botao, align) {
  const caixa = botao.getBoundingClientRect()
  const paraCima = caixa.bottom > window.innerHeight * 0.6
  return {
    ...(paraCima ? { bottom: window.innerHeight - caixa.top + 6 } : { top: caixa.bottom + 6 }),
    ...(align === 'end' ? { right: window.innerWidth - caixa.right } : { left: caixa.left }),
  }
}

/**
 * Menu suspenso. Fecha ao clicar fora, ao pressionar Esc ou ao escolher um item.
 *
 * @param {(props: object) => import('react').ReactNode} trigger
 *   Recebe as props a serem espalhadas no botão que abre o menu.
 * @param {'start'|'end'} align  Alinhamento do painel em relação ao botão.
 * @param {boolean} flutuante  Renderiza o painel sobre a página (portal), para menus dentro
 *   de áreas com rolagem — ex.: linhas de tabela — que cortariam o painel.
 */
export function DropdownMenu({ trigger, align = 'end', flutuante = false, className, children }) {
  const [open, setOpen] = useState(false)
  const [posicao, setPosicao] = useState(null)
  const rootRef = useRef(null)
  const panelRef = useRef(null)
  const triggerRef = useRef(null)

  useEffect(() => {
    if (!open) return

    function onPointerDown(event) {
      if (!rootRef.current?.contains(event.target) && !panelRef.current?.contains(event.target)) setOpen(false)
    }
    function onKeyDown(event) {
      if (event.key === 'Escape') {
        setOpen(false)
        triggerRef.current?.focus()
      }
    }
    const fechar = () => setOpen(false)

    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    if (flutuante) {
      // Posição fixa: ao rolar ou redimensionar, o painel se soltaria do botão.
      window.addEventListener('scroll', fechar, true)
      window.addEventListener('resize', fechar)
    }
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('scroll', fechar, true)
      window.removeEventListener('resize', fechar)
    }
  }, [open, flutuante])

  function alternar() {
    if (!open && flutuante && triggerRef.current) setPosicao(calcularPosicao(triggerRef.current, align))
    setOpen((value) => !value)
  }

  const painel = open && (
    <div
      ref={panelRef}
      role="menu"
      style={flutuante ? posicao : undefined}
      className={cn(
        'z-40 min-w-56 rounded-lg border border-line bg-surface p-1 shadow-overlay animate-fade-in',
        flutuante ? 'fixed' : ['absolute top-full mt-2', align === 'end' ? 'right-0' : 'left-0'],
        className,
      )}
    >
      {children}
    </div>
  )

  return (
    <DropdownContext value={{ close: () => setOpen(false) }}>
      <div ref={rootRef} className="relative">
        {trigger({
          ref: triggerRef,
          onClick: alternar,
          'aria-expanded': open,
          'aria-haspopup': 'menu',
        })}
        {flutuante ? painel && createPortal(painel, document.body) : painel}
      </div>
    </DropdownContext>
  )
}

/** Item clicável do menu. `danger` destaca ações destrutivas (ex.: Sair). */
export function DropdownItem({ icon: Icon, onSelect, danger = false, disabled = false, children }) {
  const { close } = useContext(DropdownContext)

  return (
    <button
      type="button"
      role="menuitem"
      disabled={disabled}
      onClick={() => {
        close()
        onSelect?.()
      }}
      className={cn(
        'flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-left text-[13px] font-medium transition-colors',
        'focus-visible:bg-surface-muted focus-visible:outline-none disabled:pointer-events-none disabled:opacity-50',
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
