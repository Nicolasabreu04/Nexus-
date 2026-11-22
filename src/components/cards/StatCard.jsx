import { Minus, TrendingDown, TrendingUp } from 'lucide-react'
import { cn } from '../../utils/cn.js'
import { formatarNumero, formatarVariacao } from '../../utils/formatters.js'
import { Card } from '../ui/Card.jsx'

const tonsIcone = {
  neutral: 'border-line bg-surface-muted text-fg-muted',
  warning: 'border-warning/20 bg-warning-soft text-warning-fg',
}

/**
 * Indicador numérico com comparação ao período anterior.
 *
 * @param {number|null} variacao   Percentual (ex.: 12.5). null = sem base de comparação.
 * @param {boolean} crescimentoBom  false para indicadores em que subir é ruim (pendências).
 */
export function StatCard({
  titulo,
  valor,
  descricao,
  icon: Icon,
  tom = 'neutral',
  variacao,
  comparativo,
  crescimentoBom = true,
}) {
  const direcao = variacao == null || Math.abs(variacao) < 0.5 ? 'estavel' : variacao > 0 ? 'alta' : 'baixa'
  const favoravel = direcao === 'estavel' ? null : (direcao === 'alta') === crescimentoBom
  const IconeTendencia = { alta: TrendingUp, baixa: TrendingDown, estavel: Minus }[direcao]

  return (
    <Card className="flex flex-col p-5">
      <div className="flex items-start justify-between gap-3">
        <p className="text-[13px] font-medium text-fg-muted">{titulo}</p>
        <span className={cn('grid size-8 shrink-0 place-items-center rounded-md border', tonsIcone[tom])}>
          <Icon className="size-4" aria-hidden="true" />
        </span>
      </div>

      <p className="mt-1 text-3xl font-semibold tracking-tight text-fg">{formatarNumero(valor)}</p>
      <p className="mt-1 text-[13px] text-fg-muted">{descricao}</p>

      {/* mt-auto alinha os rodapés quando os cards da linha têm alturas diferentes */}
      <div className="mt-auto pt-4">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 border-t border-line pt-3 text-xs">
        <span
          className={cn(
            'inline-flex items-center gap-1 rounded px-1.5 py-0.5 font-semibold',
            favoravel === null && 'bg-surface-muted text-fg-muted',
            favoravel === true && 'bg-success-soft text-success-fg',
            favoravel === false && 'bg-danger-soft text-danger-fg',
          )}
        >
          <IconeTendencia className="size-3.5" aria-hidden="true" />
          {variacao == null ? 'Sem base' : formatarVariacao(variacao)}
        </span>
        <span className="text-fg-muted">{comparativo}</span>
        </div>
      </div>
    </Card>
  )
}
