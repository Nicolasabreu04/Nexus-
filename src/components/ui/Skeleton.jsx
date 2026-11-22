import { cn } from '../../utils/cn.js'

/** Bloco cinza pulsante exibido enquanto o conteúdo carrega. */
export function Skeleton({ className }) {
  return <div className={cn('animate-pulse rounded-md bg-surface-muted', className)} aria-hidden="true" />
}
