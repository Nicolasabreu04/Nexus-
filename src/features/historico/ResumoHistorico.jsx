import { Activity, ClipboardList, FileCheck2, ShieldAlert } from 'lucide-react'
import { Card } from '../../components/ui/Card.jsx'
import { cn } from '../../utils/cn.js'
import { formatarNumero } from '../../utils/formatters.js'

const ITENS = [
  { chave: 'total', rotulo: 'Operações registradas', icon: Activity, tom: 'bg-surface-muted text-fg-muted' },
  { chave: 'classificacoes', rotulo: 'Classificações concluídas', icon: FileCheck2, tom: 'bg-success-soft text-success-fg' },
  { chave: 'aguardando', rotulo: 'Aguardando conferência', icon: ClipboardList, tom: 'bg-warning-soft text-warning-fg' },
  { chave: 'inconsistencias', rotulo: 'Inconsistências detectadas', icon: ShieldAlert, tom: 'bg-danger-soft text-danger-fg' },
]

/** Totais do período/filtros selecionados. */
export function ResumoHistorico({ resumo }) {
  return (
    <section aria-label="Resumo do período" className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
      {ITENS.map(({ chave, rotulo, icon: Icone, tom }) => (
        <Card key={chave} className="flex items-center gap-3 px-4 py-3.5">
          <span className={cn('grid size-9 shrink-0 place-items-center rounded-md', tom)}>
            <Icone className="size-4" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="text-xl font-semibold tabular-nums leading-tight text-fg">{formatarNumero(resumo[chave])}</p>
            <p className="truncate text-xs text-fg-muted">{rotulo}</p>
          </div>
        </Card>
      ))}
    </section>
  )
}
