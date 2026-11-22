import { cn } from '../../utils/cn.js'

/** Mensagem para listas vazias, páginas sem conteúdo ou resultados não encontrados. */
export function EmptyState({ icon: Icon, title, description, action, className }) {
  return (
    <div className={cn('flex flex-col items-center px-6 py-14 text-center', className)}>
      {Icon && (
        <span className="mb-4 grid size-11 place-items-center rounded-lg border border-line bg-surface-muted text-fg-muted">
          <Icon className="size-5" aria-hidden="true" />
        </span>
      )}
      <p className="text-[15px] font-semibold text-fg">{title}</p>
      {description && <p className="mt-1 max-w-md text-[13px] text-fg-muted">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}
