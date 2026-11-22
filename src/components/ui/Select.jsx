import { ChevronDown } from 'lucide-react'
import { cn } from '../../utils/cn.js'
import { controlClasses } from './control-styles.js'

/**
 * Select nativo estilizado (acessível por padrão, inclusive em teclado e leitores de tela).
 * @param {string} placeholder  Opção vazia exibida enquanto nada foi escolhido.
 */
export function Select({ invalid = false, placeholder, className, children, ...props }) {
  return (
    <div className="relative">
      <select
        aria-invalid={invalid || undefined}
        className={cn(controlClasses, 'cursor-pointer appearance-none pr-9', className)}
        {...props}
      >
        {placeholder && (
          <option value="" disabled>
            {placeholder}
          </option>
        )}
        {children}
      </select>
      <ChevronDown
        className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-fg-subtle"
        aria-hidden="true"
      />
    </div>
  )
}
