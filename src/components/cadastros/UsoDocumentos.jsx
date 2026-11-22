import { ArrowRight, FileText } from 'lucide-react'
import { Link } from 'react-router'
import { formatarData, formatarNumero } from '../../utils/formatters.js'
import { StatusBadge } from '../documentos/StatusBadge.jsx'
import { Skeleton } from '../ui/Skeleton.jsx'

/**
 * Uso de um cadastro nos documentos: total, divisão por departamento e últimas notas.
 * @param {object|null} uso  Resultado de obterUsoFilial / obterUsoFornecedor (null = carregando).
 * @param {string} linkDocumentos  Lista de documentos já filtrada por este cadastro.
 */
export function UsoDocumentos({ uso, linkDocumentos }) {
  if (!uso) {
    return (
      <div className="space-y-3" aria-busy="true">
        <Skeleton className="h-12" />
        <Skeleton className="h-24" />
      </div>
    )
  }

  if (uso.totalDocumentos === 0) {
    return (
      <p className="rounded-lg border border-dashed border-line px-4 py-5 text-center text-[13px] text-fg-muted">
        Nenhum documento registrado com este cadastro até o momento.
      </p>
    )
  }

  return (
    <div className="space-y-4">
      <div>
        <p className="text-[13px] text-fg-muted">
          <span className="text-lg font-semibold tabular-nums text-fg">{formatarNumero(uso.totalDocumentos)}</span>{' '}
          {uso.totalDocumentos === 1 ? 'documento registrado' : 'documentos registrados'}
          {uso.ultimoDocumentoEm && <> · último em {formatarData(uso.ultimoDocumentoEm)}</>}
        </p>
        <ul className="mt-2 flex flex-wrap gap-x-5 gap-y-1">
          {uso.porDepartamento.map((d) => (
            <li key={d.sigla} className="flex items-center gap-1.5 text-[13px] text-fg-muted" title={d.nome}>
              <span className="size-2 rounded-sm" style={{ backgroundColor: d.cor }} aria-hidden="true" />
              <span className="font-medium text-fg">{d.sigla}</span>
              <span className="tabular-nums">{formatarNumero(d.quantidade)}</span>
            </li>
          ))}
        </ul>
      </div>

      <div>
        <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-fg-subtle">Últimos documentos</p>
        <ul className="divide-y divide-line rounded-lg border border-line">
          {uso.recentes.map((doc) => (
            <li key={doc.id} className="flex items-center gap-3 px-3 py-2">
              <FileText className="size-4 shrink-0 text-fg-subtle" aria-hidden="true" />
              <Link
                to={`/documentos?doc=${doc.id}`}
                className="min-w-0 flex-1 truncate font-mono text-xs text-fg hover:text-primary hover:underline"
                title={doc.nome}
              >
                {doc.nome}
              </Link>
              <span className="hidden text-xs tabular-nums text-fg-muted sm:inline">{formatarData(doc.recebidoEm)}</span>
              <StatusBadge status={doc.status} />
            </li>
          ))}
        </ul>
      </div>

      <Link to={linkDocumentos} className="inline-flex items-center gap-1 text-[13px] font-medium text-primary hover:underline">
        Ver todos os documentos
        <ArrowRight className="size-3.5" aria-hidden="true" />
      </Link>
    </div>
  )
}
