import { cn } from '../../utils/cn.js'

/**
 * Agrupa rótulo, controle e mensagem (dica ou erro).
 * O controle filho deve receber id={htmlFor} e aria-describedby={`${htmlFor}-msg`}.
 * `acessorio` é exibido à direita do rótulo (ex.: selo "Lido do XML").
 */
export function Field({ label, htmlFor, hint, error, required = false, acessorio, className, children }) {
  const message = error || hint

  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      {label && (
        <div className="flex min-h-5 items-center justify-between gap-2">
          <label htmlFor={htmlFor} className="text-[13px] font-medium text-fg">
            {label}
            {required && (
              <span className="ml-0.5 text-danger" aria-hidden="true">
                *
              </span>
            )}
          </label>
          {acessorio}
        </div>
      )}
      {children}
      {message && (
        <p
          id={htmlFor ? `${htmlFor}-msg` : undefined}
          role={error ? 'alert' : undefined}
          className={cn('text-xs', error ? 'text-danger-fg' : 'text-fg-muted')}
        >
          {message}
        </p>
      )}
    </div>
  )
}
