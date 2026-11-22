import { useEffect, useId, useRef } from 'react'
import { X } from 'lucide-react'
import { cn } from '../../utils/cn.js'
import { Button } from './Button.jsx'

const sizes = {
  sm: 'max-w-md',
  md: 'max-w-lg',
  lg: 'max-w-2xl',
}

/**
 * Janela modal baseada no <dialog> nativo: foco preso no modal, Esc fecha
 * e o restante da página fica inerte, sem bibliotecas extras.
 *
 * @param {boolean} open
 * @param {() => void} onClose  Chamado ao clicar fora, pressionar Esc ou no botão fechar.
 * @param {import('react').ReactNode} footer  Ações (botões) alinhadas à direita.
 */
export function Modal({ open, onClose, title, description, size = 'md', footer, children }) {
  const dialogRef = useRef(null)
  const titleId = useId()
  const descriptionId = useId()

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    if (open && !dialog.open) dialog.showModal()
    if (!open && dialog.open) dialog.close()
  }, [open])

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      aria-describedby={description ? descriptionId : undefined}
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
      onClick={(event) => {
        // Clique no fundo escurecido (fora da caixa) fecha o modal.
        if (event.target === event.currentTarget) onClose()
      }}
      className={cn(
        'm-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] rounded-xl border border-line bg-surface p-0 text-fg shadow-overlay',
        'backdrop:bg-black/40 backdrop:backdrop-blur-[2px] open:animate-fade-in',
        sizes[size],
      )}
    >
      {open && (
        <div className="flex max-h-[calc(100dvh-2rem)] flex-col">
          <div className="flex items-start justify-between gap-4 px-5 pt-5">
            <div>
              <h2 id={titleId} className="text-base font-semibold text-fg">
                {title}
              </h2>
              {description && (
                <p id={descriptionId} className="mt-1 text-[13px] text-fg-muted">
                  {description}
                </p>
              )}
            </div>
            <Button variant="ghost" size="icon" onClick={onClose} aria-label="Fechar" className="-mr-1.5 -mt-1">
              <X />
            </Button>
          </div>

          {children && <div className="overflow-y-auto px-5 pt-4">{children}</div>}

          {footer && <div className="mt-5 flex flex-wrap justify-end gap-2 border-t border-line px-5 py-3.5">{footer}</div>}
          {!footer && <div className="h-5" />}
        </div>
      )}
    </dialog>
  )
}
