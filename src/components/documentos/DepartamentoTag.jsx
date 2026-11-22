import { DEPARTAMENTOS } from '../../models/departamentos.js'

/** Sigla do departamento com o marcador de cor correspondente. */
export function DepartamentoTag({ sigla }) {
  const departamento = DEPARTAMENTOS.find((d) => d.sigla === sigla)

  return (
    <span className="inline-flex items-center gap-1.5 text-[13px] font-medium text-fg" title={departamento?.nome}>
      <span
        className="size-2 shrink-0 rounded-sm"
        style={{ backgroundColor: departamento?.cor ?? 'var(--fg-subtle)' }}
        aria-hidden="true"
      />
      {sigla}
    </span>
  )
}
