import { ClipboardCheck, Copy, Eye, FileSearch, MoreHorizontal, Send } from 'lucide-react'
import { DepartamentoTag } from '../../components/documentos/DepartamentoTag.jsx'
import { StatusBadge } from '../../components/documentos/StatusBadge.jsx'
import { Button } from '../../components/ui/Button.jsx'
import { DropdownItem, DropdownMenu, DropdownSeparator } from '../../components/ui/DropdownMenu.jsx'
import { Skeleton } from '../../components/ui/Skeleton.jsx'
import { cn } from '../../utils/cn.js'
import { descreverVencimento, formatarData } from '../../utils/formatters.js'
import { situacaoVencimento } from '../../utils/vencimento.js'

const COLUNAS = ['Nome do arquivo', 'Filial', 'Fornecedor', 'Departamento', 'Referência', 'Vencimento', 'Status']

function CelulaVencimento({ documento }) {
  if (!documento.vencimento) return <span className="text-fg-subtle">—</span>
  const situacao = situacaoVencimento(documento.vencimento)
  const destaque =
    situacao === 'proximo'
      ? 'text-warning-fg'
      : situacao === 'vencido' && documento.status !== 'processado'
        ? 'text-danger-fg'
        : 'text-fg-muted'

  return (
    <div className="whitespace-nowrap">
      <p className="tabular-nums text-fg">{formatarData(documento.vencimento)}</p>
      <p className={cn('text-xs', destaque)}>{descreverVencimento(documento.vencimento)}</p>
    </div>
  )
}

function AcoesDocumento({ documento, onAbrir, onCopiar, onAcao, onEnviarConferencia }) {
  const emAberto = documento.status !== 'processado'

  return (
    <DropdownMenu
      flutuante
      className="min-w-52"
      trigger={(props) => (
        <Button {...props} variant="ghost" size="icon" aria-label={`Ações da NF ${documento.numeroNf}`}>
          <MoreHorizontal />
        </Button>
      )}
    >
      <DropdownItem icon={Eye} onSelect={() => onAbrir(documento.id, 'detalhes')}>
        Visualizar detalhes
      </DropdownItem>
      <DropdownItem icon={Copy} onSelect={() => onCopiar(documento.nomeFinal)} disabled={!documento.nomeFinal}>
        {documento.nomeFinal ? 'Copiar nome' : 'Nome ainda não gerado'}
      </DropdownItem>
      <DropdownItem icon={FileSearch} onSelect={() => onAbrir(documento.id, 'informacoes')}>
        Consultar informações
      </DropdownItem>
      {emAberto && (
        <>
          <DropdownSeparator />
          {documento.status === 'pendente' && (
            <DropdownItem icon={Send} onSelect={() => onEnviarConferencia(documento)}>
              Enviar para conferência
            </DropdownItem>
          )}
          <DropdownItem icon={ClipboardCheck} onSelect={() => onAcao('conferir', documento)}>
            {documento.status === 'inconsistente' ? 'Corrigir e classificar' : 'Conferir e classificar'}
          </DropdownItem>
        </>
      )}
    </DropdownMenu>
  )
}

/** Linhas cinzas exibidas no primeiro carregamento. */
export function TabelaDocumentosSkeleton({ linhas = 8 }) {
  return (
    <div className="divide-y divide-line" aria-busy="true" aria-label="Carregando documentos">
      {Array.from({ length: linhas }, (_, i) => (
        <div key={i} className="flex items-center gap-6 px-5 py-4">
          <div className="flex-1 space-y-2">
            <Skeleton className="h-3.5 w-3/5" />
            <Skeleton className="h-3 w-1/4" />
          </div>
          <Skeleton className="hidden h-5 w-12 sm:block" />
          <Skeleton className="hidden h-3.5 w-24 md:block" />
          <Skeleton className="h-5 w-20 rounded-full" />
        </div>
      ))}
    </div>
  )
}

/** Tabela de documentos fiscais. */
export function TabelaDocumentos({ documentos, cadastroFornecedor, onAbrir, onCopiar, onAcao, onEnviarConferencia }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[1040px] text-[13px]">
        <thead>
          <tr className="border-b border-line bg-surface-muted/50 text-left text-xs text-fg-muted">
            {COLUNAS.map((coluna) => (
              <th key={coluna} scope="col" className="px-4 py-2.5 font-medium first:pl-5">
                {coluna}
              </th>
            ))}
            <th scope="col" className="w-14 py-2.5 pr-5">
              <span className="sr-only">Ações</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {documentos.map((documento) => (
            <tr key={documento.id} className="border-b border-line transition-colors last:border-0 hover:bg-surface-muted/50">
              <td className="w-[34%] max-w-0 py-3 pl-5 pr-4">
                <button
                  type="button"
                  onClick={() => onAbrir(documento.id, 'detalhes')}
                  className="block max-w-full rounded text-left focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-primary/25"
                  title={documento.nomeFinal ?? documento.arquivoOriginal?.nome}
                >
                  <span
                    className={cn(
                      'block truncate font-mono text-[12.5px] font-medium hover:underline',
                      documento.nomeFinal ? 'text-fg' : 'text-fg-muted',
                    )}
                  >
                    {documento.nomeFinal ?? documento.arquivoOriginal?.nome}
                  </span>
                </button>
                <p className="mt-0.5 truncate text-xs text-fg-muted">
                  NF <span className="font-mono tabular-nums">{documento.numeroNf}</span> · Recebido em{' '}
                  {formatarData(documento.recebidoEm)}
                  {!documento.nomeFinal && <span className="text-warning-fg"> · Nomenclatura pendente</span>}
                </p>
              </td>
              <td className="px-4 py-3">
                <span className="rounded bg-surface-muted px-1.5 py-0.5 font-mono text-xs font-medium text-fg">
                  {documento.filial}
                </span>
              </td>
              <td className="px-4 py-3">
                <p className="font-medium text-fg">{cadastroFornecedor(documento.fornecedor)?.nome ?? documento.fornecedor}</p>
              </td>
              <td className="px-4 py-3">
                <DepartamentoTag sigla={documento.departamento} />
              </td>
              <td className="whitespace-nowrap px-4 py-3">
                {documento.numeroReferencia ? (
                  <span className="font-mono text-[12.5px] tabular-nums text-fg">
                    {documento.tipoReferencia}
                    {documento.numeroReferencia}
                  </span>
                ) : (
                  <span className="text-xs font-medium text-danger-fg">Não informada</span>
                )}
              </td>
              <td className="px-4 py-3">
                <CelulaVencimento documento={documento} />
              </td>
              <td className="px-4 py-3">
                <StatusBadge status={documento.status} />
              </td>
              <td className="py-3 pr-5 text-right">
                <AcoesDocumento
                  documento={documento}
                  onAbrir={onAbrir}
                  onCopiar={onCopiar}
                  onAcao={onAcao}
                  onEnviarConferencia={onEnviarConferencia}
                />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
