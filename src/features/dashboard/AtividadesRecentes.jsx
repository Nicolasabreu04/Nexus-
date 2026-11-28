import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router'
import { DepartamentoTag } from '../../components/documentos/DepartamentoTag.jsx'
import { StatusBadge } from '../../components/documentos/StatusBadge.jsx'
import { Card, CardDescription, CardHeader, CardTitle } from '../../components/ui/Card.jsx'
import { cn } from '../../utils/cn.js'
import { formatarDataHora } from '../../utils/formatters.js'

const COLUNAS = ['Filial', 'Nº da NF', 'Fornecedor', 'Departamento', 'Processado em', 'Status']
/** Em notebooks (até ~1400 px) a coluna de departamento sai para o status caber sem rolagem. */
const SO_TELA_GRANDE = 'hidden min-[1400px]:table-cell'

/** Tabela com as últimas notas movimentadas no sistema. */
export function AtividadesRecentes({ documentos }) {
  return (
    <Card className="flex flex-col overflow-hidden">
      <CardHeader>
        <div>
          <CardTitle>Atividades recentes</CardTitle>
          <CardDescription>Últimas notas registradas e processadas</CardDescription>
        </div>
        <Link
          to="/documentos"
          className="inline-flex shrink-0 items-center gap-1 text-[13px] font-medium text-primary hover:underline"
        >
          Ver todos
          <ArrowRight className="size-3.5" aria-hidden="true" />
        </Link>
      </CardHeader>

      <div className="relative overflow-x-auto">
        <table className="w-full min-w-[560px] text-[13px]">
          <thead>
            <tr className="border-b border-line bg-surface-muted/50 text-left text-xs text-fg-muted">
              {COLUNAS.map((coluna) => (
                <th
                  key={coluna}
                  scope="col"
                  className={cn(
                    'whitespace-nowrap px-3 py-2.5 font-medium first:pl-5 last:pr-5',
                    coluna === 'Departamento' && SO_TELA_GRANDE,
                  )}
                >
                  {coluna}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {documentos.map((documento) => (
              <tr key={documento.id} className="border-b border-line transition-colors last:border-0 hover:bg-surface-muted/50">
                <td className="px-3 py-3 first:pl-5 last:pr-5">
                  <span className="rounded bg-surface-muted px-1.5 py-0.5 font-mono text-xs font-medium text-fg">
                    {documento.filial}
                  </span>
                </td>
                <td className="px-3 py-3 font-mono tabular-nums">
                  <Link to={`/documentos?doc=${documento.id}`} className="text-fg hover:text-primary hover:underline">
                    {documento.numeroNf}
                  </Link>
                </td>
                <td className="px-3 py-3 font-medium text-fg">{documento.fornecedor}</td>
                <td className={cn('px-3 py-3', SO_TELA_GRANDE)}>
                  <DepartamentoTag sigla={documento.departamento} />
                </td>
                <td className="whitespace-nowrap px-3 py-3 tabular-nums text-fg-muted">
                  {documento.processadoEm ? formatarDataHora(documento.processadoEm) : '—'}
                </td>
                <td className="px-3 py-3 first:pl-5 last:pr-5">
                  <StatusBadge status={documento.status} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  )
}
