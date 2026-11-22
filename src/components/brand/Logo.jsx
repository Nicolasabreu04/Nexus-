import { usePreferencias } from '../../hooks/usePreferencias.js'
import { PREFERENCIAS_PADRAO } from '../../models/preferencias.js'
import { cn } from '../../utils/cn.js'

/**
 * Marca do NEXUS NF: monograma "N" + wordmark com selo "NF".
 * Se o nome do sistema for alterado em Configurações, o wordmark exibe o novo nome.
 * @param {boolean} collapsed  Exibe apenas o monograma (sidebar recolhida).
 */
export function Logo({ collapsed = false, className }) {
  const { nomeSistema } = usePreferencias().preferencias
  const nomePadrao = nomeSistema === PREFERENCIAS_PADRAO.nomeSistema

  return (
    <div className={cn('flex select-none items-center gap-2.5', className)}>
      <span
        className="grid size-7 shrink-0 place-items-center rounded-md bg-brand text-[13px] font-bold text-brand-fg"
        aria-hidden="true"
      >
        {nomeSistema.trim().charAt(0).toUpperCase()}
      </span>
      {collapsed ? (
        <span className="sr-only">{nomeSistema}</span>
      ) : nomePadrao ? (
        <span className="flex items-center gap-1.5 text-[15px] font-semibold tracking-tight text-brand">
          NEXUS
          <span className="rounded bg-primary px-1 py-px text-[10px] font-semibold tracking-wider text-primary-fg">
            NF
          </span>
        </span>
      ) : (
        <span className="truncate text-[15px] font-semibold tracking-tight text-brand">{nomeSistema}</span>
      )}
    </div>
  )
}
