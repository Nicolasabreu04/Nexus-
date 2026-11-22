import { useState } from 'react'
import { createPortal } from 'react-dom'
import { cn } from '../../utils/cn.js'

/**
 * Dica flutuante exibida ao passar o mouse ou focar o elemento.
 * Renderizada em portal para não ser cortada por containers com overflow (ex.: sidebar).
 *
 * @param {'right'|'bottom'} side
 * @param {boolean} disabled  Renderiza apenas o conteúdo, sem dica.
 */
export function Tooltip({ content, side = 'right', disabled = false, className, children }) {
  const [position, setPosition] = useState(null)

  if (disabled) return children

  function show(event) {
    const rect = event.currentTarget.getBoundingClientRect()
    setPosition(
      side === 'right'
        ? { top: rect.top + rect.height / 2, left: rect.right + 8 }
        : { top: rect.bottom + 6, left: rect.left + rect.width / 2 },
    )
  }

  const hide = () => setPosition(null)

  return (
    <div
      className={className}
      onMouseEnter={show}
      onMouseLeave={hide}
      onFocus={show}
      onBlur={hide}
    >
      {children}
      {position &&
        createPortal(
          <div
            role="tooltip"
            style={position}
            className={cn(
              'pointer-events-none fixed z-[60] whitespace-nowrap rounded-md bg-fg px-2 py-1 text-xs font-medium text-canvas shadow-overlay animate-fade-in',
              side === 'right' ? '-translate-y-1/2' : '-translate-x-1/2',
            )}
          >
            {content}
          </div>,
          document.body,
        )}
    </div>
  )
}
