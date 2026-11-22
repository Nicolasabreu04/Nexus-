import { formatarNumero } from '../../utils/formatters.js'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/Card.jsx'

const pct = (valor) => `${Math.round(valor)}%`

/**
 * Distribuição das notas por departamento.
 * Barra segmentada fina (proporção de relance) + lista com nome, quantidade e percentual.
 * Escolhida no lugar de rosca/pizza: comparar comprimentos é mais preciso que comparar ângulos.
 */
export function DepartmentDistribution({ total, itens }) {
  const descricaoAcessivel = itens.map((d) => `${d.sigla} ${pct(d.percentual)}`).join(', ')

  return (
    <Card className="flex flex-col">
      <CardHeader>
        <div>
          <CardTitle>Distribuição por departamento</CardTitle>
          <CardDescription>Últimos 6 meses</CardDescription>
        </div>
      </CardHeader>

      <CardContent className="flex flex-1 flex-col">
        <p className="text-3xl font-semibold tracking-tight text-fg">{formatarNumero(total)}</p>
        <p className="text-[13px] text-fg-muted">notas registradas</p>

        <div className="mt-5 flex h-2 w-full gap-0.5" role="img" aria-label={`Distribuição: ${descricaoAcessivel}`}>
          {itens
            .filter((d) => d.quantidade > 0)
            .map((d) => (
              <div
                key={d.sigla}
                className="h-full first:rounded-l-full last:rounded-r-full"
                style={{ width: `${d.percentual}%`, backgroundColor: d.cor }}
                title={`${d.sigla} · ${formatarNumero(d.quantidade)} notas (${pct(d.percentual)})`}
              />
            ))}
        </div>

        <ul className="mt-4 divide-y divide-line">
          {itens.map((d) => (
            <li key={d.sigla} className="flex items-center gap-3 py-3">
              <span className="size-2.5 shrink-0 rounded-sm" style={{ backgroundColor: d.cor }} aria-hidden="true" />
              <p className="min-w-0 flex-1 truncate text-[13px]">
                <span className="font-semibold text-fg">{d.sigla}</span>
                <span className="text-fg-muted"> · {d.nome}</span>
              </p>
              <span className="text-[13px] font-semibold tabular-nums text-fg">{formatarNumero(d.quantidade)}</span>
              <span className="w-10 text-right text-xs tabular-nums text-fg-muted">{pct(d.percentual)}</span>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  )
}
