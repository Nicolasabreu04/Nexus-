import { useRef } from 'react'
import { CalendarDays } from 'lucide-react'
import { brParaIso, isoParaBr } from '../../utils/datas.js'
import { mascararData } from '../../utils/masks.js'
import { cn } from '../../utils/cn.js'
import { controlClasses } from './control-styles.js'

/**
 * Campo de data no formato brasileiro (DD/MM/AAAA), com máscara durante a digitação
 * e botão que abre o calendário nativo do navegador.
 *
 * @param {string} value     Texto no formato DD/MM/AAAA (pode estar incompleto).
 * @param {(valor: string) => void} onChange
 */
export function DateInput({ value, onChange, onBlur, invalid = false, disabled, className, ...props }) {
  const seletorRef = useRef(null)

  function abrirCalendario() {
    try {
      seletorRef.current?.showPicker()
    } catch {
      // Navegador sem suporte ao calendário nativo: a digitação continua disponível.
    }
  }

  return (
    <div className="relative">
      <input
        type="text"
        inputMode="numeric"
        autoComplete="off"
        placeholder="DD/MM/AAAA"
        maxLength={10}
        value={value}
        onChange={(event) => onChange(mascararData(event.target.value))}
        onBlur={onBlur}
        disabled={disabled}
        aria-invalid={invalid || undefined}
        className={cn(controlClasses, 'pr-10 tabular-nums', className)}
        {...props}
      />
      <button
        type="button"
        onClick={abrirCalendario}
        disabled={disabled}
        aria-label="Abrir calendário"
        tabIndex={-1}
        className="absolute right-1.5 top-1/2 grid size-7 -translate-y-1/2 place-items-center rounded text-fg-subtle transition-colors hover:bg-surface-muted hover:text-fg disabled:pointer-events-none"
      >
        <CalendarDays className="size-4" aria-hidden="true" />
      </button>
      {/* Seletor nativo invisível, usado só para exibir o calendário. */}
      <input
        ref={seletorRef}
        type="date"
        tabIndex={-1}
        aria-hidden="true"
        value={brParaIso(value) ?? ''}
        onChange={(event) => {
          onChange(isoParaBr(event.target.value))
          onBlur?.()
        }}
        className="pointer-events-none absolute bottom-0 right-0 size-0 opacity-0"
      />
    </div>
  )
}
