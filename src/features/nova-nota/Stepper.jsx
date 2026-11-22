import { Check } from 'lucide-react'
import { cn } from '../../utils/cn.js'

const PASSOS = [
  { chave: 'upload', titulo: 'Documento', descricao: 'Recebimento do arquivo' },
  { chave: 'dados', titulo: 'Identificação', descricao: 'Dados e classificação' },
  { chave: 'revisao', titulo: 'Revisão', descricao: 'Conferência e confirmação' },
]

/** Indicador de progresso do fluxo de Nova Nota Fiscal. */
export function Stepper({ etapaAtual }) {
  const indiceAtual = etapaAtual === 'sucesso' ? PASSOS.length : PASSOS.findIndex((p) => p.chave === etapaAtual)

  return (
    <nav aria-label="Progresso">
      <ol className="flex items-center gap-2 sm:gap-3">
        {PASSOS.map((passo, indice) => {
          const concluido = indice < indiceAtual
          const atual = indice === indiceAtual
          return (
            <li key={passo.chave} className="flex flex-1 items-center gap-2 sm:gap-3">
              <div className="flex min-w-0 items-center gap-2.5" aria-current={atual ? 'step' : undefined}>
                <span
                  className={cn(
                    'grid size-7 shrink-0 place-items-center rounded-full text-xs font-semibold transition-colors duration-200',
                    concluido && 'bg-primary text-primary-fg',
                    atual && 'bg-primary-soft text-primary ring-2 ring-primary',
                    !concluido && !atual && 'border border-line-strong bg-surface text-fg-muted',
                  )}
                >
                  {concluido ? <Check className="size-3.5" strokeWidth={3} aria-label="Concluído" /> : indice + 1}
                </span>
                <span className="hidden min-w-0 sm:block">
                  <span className={cn('block truncate text-[13px] font-semibold', atual || concluido ? 'text-fg' : 'text-fg-muted')}>
                    {passo.titulo}
                  </span>
                  <span className="block truncate text-xs text-fg-muted">{passo.descricao}</span>
                </span>
              </div>
              {indice < PASSOS.length - 1 && (
                <span
                  className={cn('h-px flex-1 transition-colors duration-200', concluido ? 'bg-primary' : 'bg-line')}
                  aria-hidden="true"
                />
              )}
            </li>
          )
        })}
      </ol>
    </nav>
  )
}
