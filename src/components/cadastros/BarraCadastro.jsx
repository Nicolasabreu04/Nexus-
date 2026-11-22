import { FilterX } from 'lucide-react'
import { formatarNumero } from '../../utils/formatters.js'
import { HeaderSearch } from '../header/HeaderSearch.jsx'
import { Button } from '../ui/Button.jsx'
import { SegmentedControl } from '../ui/SegmentedControl.jsx'

/**
 * Barra acima das tabelas de cadastro: título, contagem, filtro de situação e
 * (em telas pequenas) a pesquisa — no desktop ela fica no cabeçalho da página.
 */
export function BarraCadastro({ icon: Icone, titulo, rotulos, total, exibidos, filtros, ativos, onFiltrar, onLimpar, placeholderBusca }) {
  const opcoes = [
    { value: '', label: 'Todos' },
    { value: 'ativos', label: rotulos.ativos },
    { value: 'inativos', label: rotulos.inativos },
  ]

  return (
    <div className="space-y-3 border-b border-line px-5 py-3.5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <Icone className="size-4 text-fg-muted" aria-hidden="true" />
          <h2 className="text-sm font-semibold text-fg">{titulo}</h2>
          <span className="text-[13px] text-fg-muted" aria-live="polite">
            {exibidos === total ? `${formatarNumero(total)} no total` : `${formatarNumero(exibidos)} de ${formatarNumero(total)}`}
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {ativos > 0 && (
            <Button variant="ghost" size="sm" onClick={onLimpar} className="text-primary hover:text-primary">
              <FilterX />
              Limpar filtros
            </Button>
          )}
          <SegmentedControl
            aria-label="Situação"
            size="sm"
            options={opcoes}
            value={filtros.status}
            onChange={(status) => onFiltrar({ status })}
          />
        </div>
      </div>
      <HeaderSearch placeholder={placeholderBusca} className="md:hidden" />
    </div>
  )
}
