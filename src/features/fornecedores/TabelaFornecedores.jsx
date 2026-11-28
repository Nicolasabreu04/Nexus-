import { FileSearch, MoreHorizontal, Pencil, Power, PowerOff } from 'lucide-react'
import { StatusCadastroBadge } from '../../components/cadastros/StatusCadastroBadge.jsx'
import { Button } from '../../components/ui/Button.jsx'
import { DropdownItem, DropdownMenu, DropdownSeparator } from '../../components/ui/DropdownMenu.jsx'
import { cn } from '../../utils/cn.js'
import { formatarData, formatarNumero } from '../../utils/formatters.js'
import { mascararCnpj } from '../../utils/masks.js'

const COLUNAS = ['Nome do fornecedor', 'Nome padronizado', 'CNPJ', 'Contrato', 'Documentos', 'Último documento', 'Status']

const contrato = (numero) =>
  numero ? <span className="font-mono text-[12.5px]">CTT{numero}</span> : <span className="text-fg-subtle">—</span>

function AcoesFornecedor({ fornecedor, onEditar, onDetalhes, onAlterarStatus }) {
  return (
    <DropdownMenu
      flutuante
      className="min-w-48"
      trigger={(props) => (
        <Button {...props} variant="ghost" size="icon" aria-label={`Ações do fornecedor ${fornecedor.nome}`}>
          <MoreHorizontal />
        </Button>
      )}
    >
      <DropdownItem icon={FileSearch} onSelect={() => onDetalhes(fornecedor)}>
        Consultar informações
      </DropdownItem>
      {/* Editar e desativar: só para quem pode alterar cadastros (administrador). */}
      {onEditar && (
        <>
          <DropdownItem icon={Pencil} onSelect={() => onEditar(fornecedor)}>
            Editar
          </DropdownItem>
          <DropdownSeparator />
          <DropdownItem icon={fornecedor.ativo ? PowerOff : Power} danger={fornecedor.ativo} onSelect={() => onAlterarStatus(fornecedor)}>
            {fornecedor.ativo ? 'Desativar' : 'Reativar'}
          </DropdownItem>
        </>
      )}
    </DropdownMenu>
  )
}

function NomeFornecedor({ fornecedor, onDetalhes }) {
  return (
    <button
      type="button"
      onClick={() => onDetalhes(fornecedor)}
      className="rounded text-left font-medium text-fg hover:underline focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-primary/25"
    >
      {fornecedor.nome}
    </button>
  )
}

const Padronizado = ({ nome }) => (
  <span className="rounded bg-surface-muted px-1.5 py-0.5 font-mono text-xs font-medium text-fg">{nome}</span>
)

const cnpjOuAviso = (cnpj) => (cnpj ? mascararCnpj(cnpj) : <span className="font-sans text-fg-subtle">CNPJ não cadastrado</span>)

/**
 * Fornecedores: cartões no celular; tabela a partir do tablet, com as ações fixas à direita.
 */
export function TabelaFornecedores({ fornecedores, ...acoes }) {
  return (
    <>
      <ul className="divide-y divide-line md:hidden">
        {fornecedores.map((fornecedor) => (
          <li key={fornecedor.id} className={cn('flex items-start gap-2 px-4 py-3 text-[13px]', !fornecedor.ativo && 'text-fg-muted')}>
            <div className="min-w-0 flex-1">
              <NomeFornecedor fornecedor={fornecedor} onDetalhes={acoes.onDetalhes} />
              <p className="mt-1 flex flex-wrap items-center gap-2 text-xs text-fg-muted">
                <Padronizado nome={fornecedor.nomePadronizado} />
                {formatarNumero(fornecedor.totalDocumentos)} documentos
              </p>
              <p className="mt-1 font-mono text-xs">{cnpjOuAviso(fornecedor.cnpj)}</p>
              {fornecedor.numeroContrato && <p className="mt-1 text-xs">Contrato {contrato(fornecedor.numeroContrato)}</p>}
              <div className="mt-2">
                <StatusCadastroBadge ativo={fornecedor.ativo} />
              </div>
            </div>
            <AcoesFornecedor fornecedor={fornecedor} {...acoes} />
          </li>
        ))}
      </ul>

      <div className="relative hidden overflow-x-auto md:block">
        <table className="w-full min-w-[880px] text-[13px]">
          <thead>
            <tr className="border-b border-line bg-surface-muted/50 text-left text-xs text-fg-muted">
              {COLUNAS.map((coluna) => (
                <th key={coluna} scope="col" className="whitespace-nowrap px-4 py-2.5 font-medium first:pl-5">
                  {coluna}
                </th>
              ))}
              <th scope="col" className="sticky right-0 w-14 bg-[color-mix(in_oklab,var(--surface-muted)_50%,var(--surface))] py-2.5 pr-5">
                <span className="sr-only">Ações</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {fornecedores.map((fornecedor) => (
              <tr
                key={fornecedor.id}
                className={cn(
                  'border-b border-line transition-colors last:border-0 hover:bg-surface-muted/50',
                  !fornecedor.ativo && 'text-fg-muted',
                )}
              >
                <td className="py-3 pl-5 pr-4">
                  <NomeFornecedor fornecedor={fornecedor} onDetalhes={acoes.onDetalhes} />
                </td>
                <td className="px-4 py-3">
                  <Padronizado nome={fornecedor.nomePadronizado} />
                </td>
                <td className="whitespace-nowrap px-4 py-3 font-mono text-[12.5px]">{cnpjOuAviso(fornecedor.cnpj)}</td>
                <td className="whitespace-nowrap px-4 py-3">{contrato(fornecedor.numeroContrato)}</td>
                <td className="px-4 py-3 tabular-nums">{formatarNumero(fornecedor.totalDocumentos)}</td>
                <td className="px-4 py-3 tabular-nums text-fg-muted">
                  {fornecedor.ultimoDocumentoEm ? formatarData(fornecedor.ultimoDocumentoEm) : '—'}
                </td>
                <td className="px-4 py-3">
                  <StatusCadastroBadge ativo={fornecedor.ativo} />
                </td>
                <td className="sticky right-0 bg-surface py-3 pl-2 pr-5 text-right">
                  <AcoesFornecedor fornecedor={fornecedor} {...acoes} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  )
}
