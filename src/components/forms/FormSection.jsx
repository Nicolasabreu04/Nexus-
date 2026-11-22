/**
 * Bloco do formulário com identificador (A, B, C…), título e descrição.
 * `acessorio` é exibido à direita do título (ex.: selo de origem do dado).
 */
export function FormSection({ letra, titulo, descricao, acessorio, children }) {
  return (
    <section className="rounded-lg border border-line bg-surface" aria-labelledby={`secao-${letra}`}>
      <div className="flex items-start gap-3 border-b border-line px-5 py-4">
        <span
          className="grid size-6 shrink-0 place-items-center rounded-md bg-brand text-[11px] font-bold text-brand-fg"
          aria-hidden="true"
        >
          {letra}
        </span>
        <div className="min-w-0 flex-1">
          <h2 id={`secao-${letra}`} className="text-sm font-semibold text-fg">
            {titulo}
          </h2>
          {descricao && <p className="mt-0.5 text-[13px] text-fg-muted">{descricao}</p>}
        </div>
        {acessorio && <div className="shrink-0">{acessorio}</div>}
      </div>
      <div className="p-5">{children}</div>
    </section>
  )
}
