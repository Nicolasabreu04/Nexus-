import { cn } from '../../utils/cn.js'

const tones = {
  neutral: 'bg-surface-muted text-fg-muted ring-line',
  info: 'bg-primary-soft text-primary ring-primary/20',
  success: 'bg-success-soft text-success-fg ring-success/20',
  warning: 'bg-warning-soft text-warning-fg ring-warning/25',
  danger: 'bg-danger-soft text-danger-fg ring-danger/20',
}

const dotTones = {
  neutral: 'bg-fg-subtle',
  info: 'bg-primary',
  success: 'bg-success',
  warning: 'bg-warning',
  danger: 'bg-danger',
}

/**
 * Selo de status.
 * @param {'neutral'|'info'|'success'|'warning'|'danger'} tone
 * @param {boolean} dot  Exibe um ponto colorido antes do texto.
 */
export function Badge({ tone = 'neutral', dot = false, className, children }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset',
        tones[tone],
        className,
      )}
    >
      {dot && <span className={cn('size-1.5 rounded-full', dotTones[tone])} aria-hidden="true" />}
      {children}
    </span>
  )
}
