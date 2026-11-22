import { cn } from '../../utils/cn.js'

/**
 * Marca do NEXUS NF: monograma "N" + wordmark com selo "NF".
 * @param {boolean} collapsed  Exibe apenas o monograma (sidebar recolhida).
 */
export function Logo({ collapsed = false, className }) {
  return (
    <div className={cn('flex select-none items-center gap-2.5', className)}>
      <span
        className="grid size-7 shrink-0 place-items-center rounded-md bg-brand text-[13px] font-bold text-brand-fg"
        aria-hidden="true"
      >
        N
      </span>
      {collapsed ? (
        <span className="sr-only">NEXUS NF</span>
      ) : (
        <span className="flex items-center gap-1.5 text-[15px] font-semibold tracking-tight text-brand">
          NEXUS
          <span className="rounded bg-primary px-1 py-px text-[10px] font-semibold tracking-wider text-primary-fg">
            NF
          </span>
        </span>
      )}
    </div>
  )
}
