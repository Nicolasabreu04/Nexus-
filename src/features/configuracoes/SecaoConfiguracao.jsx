/** Bloco de Configurações com âncora (#id), ícone, título e descrição. */
export function SecaoConfiguracao({ id, icon: Icone, titulo, descricao, children }) {
  return (
    <section id={id} aria-labelledby={`${id}-titulo`} className="scroll-mt-20 rounded-lg border border-line bg-surface">
      <div className="flex items-start gap-3 border-b border-line px-5 py-4">
        <span className="grid size-8 shrink-0 place-items-center rounded-md bg-surface-muted text-fg-muted">
          <Icone className="size-4" aria-hidden="true" />
        </span>
        <div>
          <h2 id={`${id}-titulo`} className="text-sm font-semibold text-fg">
            {titulo}
          </h2>
          {descricao && <p className="mt-0.5 text-[13px] text-fg-muted">{descricao}</p>}
        </div>
      </div>
      <div className="divide-y divide-line">{children}</div>
    </section>
  )
}

/** Linha de configuração: rótulo e explicação à esquerda, controle à direita. */
export function LinhaConfiguracao({ titulo, descricao, children, empilhar = false }) {
  return (
    <div className={empilhar ? 'space-y-3 px-5 py-4' : 'grid gap-3 px-5 py-4 md:grid-cols-[minmax(0,15rem)_minmax(0,1fr)] md:gap-8'}>
      <div>
        <h3 className="text-[13px] font-semibold text-fg">{titulo}</h3>
        {descricao && <p className="mt-0.5 text-xs leading-relaxed text-fg-muted">{descricao}</p>}
      </div>
      <div className="min-w-0">{children}</div>
    </div>
  )
}
