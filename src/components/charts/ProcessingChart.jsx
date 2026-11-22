import { useState } from 'react'
import { BarChart3, Table2 } from 'lucide-react'
import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { formatarNumero } from '../../utils/formatters.js'
import { Card, CardDescription, CardHeader, CardTitle } from '../ui/Card.jsx'
import { SegmentedControl } from '../ui/SegmentedControl.jsx'

const VISOES = [
  { value: 'grafico', label: 'Gráfico', icon: BarChart3 },
  { value: 'tabela', label: 'Tabela', icon: Table2 },
]

const ticks = { fill: 'var(--fg-muted)', fontSize: 12 }

function ChartTooltip({ active, payload }) {
  if (!active || !payload?.length) return null
  const mes = payload[0].payload

  return (
    <div className="rounded-md border border-line bg-surface px-3 py-2 text-xs shadow-overlay">
      <p className="mb-1.5 font-medium capitalize text-fg">
        {mes.mesCompleto}
        {mes.parcial && <span className="font-normal normal-case text-fg-muted"> · parcial</span>}
      </p>
      <p className="flex items-center gap-2">
        <span className="h-0.5 w-3 rounded-full bg-primary" aria-hidden="true" />
        <span className="font-semibold text-fg">{formatarNumero(mes.processadas)}</span>
        <span className="text-fg-muted">processadas</span>
      </p>
      <p className="mt-0.5 pl-5 text-fg-muted">
        de <span className="font-medium text-fg">{formatarNumero(mes.recebidas)}</span> recebidas
      </p>
    </div>
  )
}

function TabelaMensal({ dados }) {
  return (
    <div className="relative overflow-x-auto">
      <table className="w-full text-[13px]">
        <thead>
          <tr className="border-b border-line text-left text-xs text-fg-muted">
            <th className="py-2 pr-4 font-medium">Mês</th>
            <th className="py-2 pr-4 text-right font-medium">Recebidas</th>
            <th className="py-2 pr-4 text-right font-medium">Processadas</th>
            <th className="py-2 text-right font-medium">Taxa</th>
          </tr>
        </thead>
        <tbody className="tabular-nums">
          {dados.map((mes) => (
            <tr key={mes.chave} className="border-b border-line last:border-0">
              <td className="py-2.5 pr-4 capitalize text-fg">
                {mes.mesCompleto}
                {mes.parcial && <span className="normal-case text-fg-muted"> (parcial)</span>}
              </td>
              <td className="py-2.5 pr-4 text-right text-fg-muted">{formatarNumero(mes.recebidas)}</td>
              <td className="py-2.5 pr-4 text-right font-medium text-fg">{formatarNumero(mes.processadas)}</td>
              <td className="py-2.5 text-right text-fg-muted">
                {mes.recebidas ? `${Math.round((mes.processadas / mes.recebidas) * 100)}%` : '—'}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

/**
 * Volume de notas processadas por mês (série única, barras).
 * O mês atual aparece mais claro por ser parcial. Alterna para tabela (acessibilidade).
 */
export function ProcessingChart({ dados }) {
  const [visao, setVisao] = useState('grafico')
  const total = dados.reduce((soma, mes) => soma + mes.processadas, 0)

  return (
    <Card className="flex flex-col">
      <CardHeader className="flex-wrap">
        <div>
          <CardTitle>Notas processadas por mês</CardTitle>
          <CardDescription>
            {formatarNumero(total)} notas nos últimos {dados.length} meses · mês atual parcial
          </CardDescription>
        </div>
        <SegmentedControl aria-label="Forma de exibição" size="sm" options={VISOES} value={visao} onChange={setVisao} />
      </CardHeader>

      <div className="flex-1 px-5 pb-4 pt-5">
        {visao === 'grafico' ? (
          <div className="h-64" role="img" aria-label={`Gráfico de barras: ${dados.map((m) => `${m.rotulo} ${m.processadas}`).join(', ')}`}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={dados} margin={{ top: 4, right: 4, bottom: 0, left: -12 }}>
                <CartesianGrid vertical={false} stroke="var(--line)" />
                <XAxis dataKey="rotulo" tickLine={false} axisLine={false} tick={ticks} dy={6} />
                <YAxis allowDecimals={false} tickLine={false} axisLine={false} tick={ticks} width={40} />
                <Tooltip cursor={{ fill: 'var(--surface-muted)' }} content={ChartTooltip} />
                <Bar dataKey="processadas" radius={[4, 4, 0, 0]} maxBarSize={24} isAnimationActive>
                  {dados.map((mes) => (
                    <Cell key={mes.chave} fill="var(--primary)" fillOpacity={mes.parcial ? 0.45 : 1} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <TabelaMensal dados={dados} />
        )}
      </div>
    </Card>
  )
}
