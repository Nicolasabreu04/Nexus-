import { Check } from 'lucide-react'
import { cn } from '../../utils/cn.js'

/**
 * Cards selecionáveis de escolha única (radio nativo, acessível por teclado com as setas).
 *
 * @param {{ value: string, titulo: string, subtitulo?: string, descricao?: string,
 *           icon?: import('react').ComponentType, cor?: string }[]} opcoes
 */
export function OptionCards({ name, opcoes, value, onChange, onBlur, invalid = false, className, ...props }) {
  return (
    <div role="radiogroup" className={cn('grid gap-3 sm:grid-cols-3', className)} {...props}>
      {opcoes.map((opcao) => {
        const selecionado = opcao.value === value
        const Icone = opcao.icon
        return (
          <label
            key={opcao.value}
            className={cn(
              'relative flex cursor-pointer flex-col rounded-lg border bg-surface p-4 transition-all duration-150',
              'has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-primary',
              selecionado
                ? 'border-primary bg-primary-soft/60 ring-1 ring-primary'
                : invalid
                  ? 'border-danger/60 hover:border-danger'
                  : 'border-line hover:border-line-strong hover:bg-surface-muted/40',
            )}
          >
            <input
              type="radio"
              name={name}
              value={opcao.value}
              checked={selecionado}
              onChange={() => onChange(opcao.value)}
              onBlur={onBlur}
              className="sr-only"
            />

            <span className="flex items-center justify-between">
              {Icone && (
                <span
                  className="grid size-8 place-items-center rounded-md text-white"
                  style={{ backgroundColor: opcao.cor ?? 'var(--primary)' }}
                >
                  <Icone className="size-4" aria-hidden="true" />
                </span>
              )}
              <span
                className={cn(
                  'grid size-5 place-items-center rounded-full border transition-colors',
                  selecionado ? 'border-primary bg-primary text-primary-fg' : 'border-line-strong bg-surface',
                )}
                aria-hidden="true"
              >
                {selecionado && <Check className="size-3" strokeWidth={3} />}
              </span>
            </span>

            <span className="mt-3 text-sm font-semibold text-fg">
              {opcao.titulo}
              {opcao.subtitulo && <span className="font-normal text-fg-muted"> — {opcao.subtitulo}</span>}
            </span>
            {opcao.descricao && <span className="mt-1 text-xs leading-relaxed text-fg-muted">{opcao.descricao}</span>}
          </label>
        )
      })}
    </div>
  )
}
