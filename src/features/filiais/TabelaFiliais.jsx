import { FileSearch, MoreHorizontal, Pencil, Power, PowerOff } from 'lucide-react'
import { StatusCadastroBadge } from '../../components/cadastros/StatusCadastroBadge.jsx'
import { Button } from '../../components/ui/Button.jsx'
import { DropdownItem, DropdownMenu, DropdownSeparator } from '../../components/ui/DropdownMenu.jsx'
import { cn } from '../../utils/cn.js'
import { formatarNumero } from '../../utils/formatters.js'
import { mascararCnpj } from '../../utils/masks.js'

const COLUNAS = ['Nome da filial', 'Sigla', 'CNPJ', 'Localidade', 'Documentos', 'Status']

function AcoesFilial({ filial, onEditar, onDetalhes, onAlterarStatus }) {
  return (
    <DropdownMenu
      flutuante
      className="min-w-48"
      trigger={(props) => (
        <Button {...props} variant="ghost" size="icon" aria-label={`Ações da filial ${filial.sigla}`}>
          <MoreHorizontal />
        </Button>
      )}
    >
      <DropdownItem icon={FileSearch} onSelect={() => onDetalhes(filial)}>
        Consultar informações
      </DropdownItem>
      {/* Editar e desativar: só para quem pode alterar cadastros (administrador). */}
      {onEditar && (
        <>
          <DropdownItem icon={Pencil} onSelect={() => onEditar(filial)}>
            Editar
          </DropdownItem>
          <DropdownSeparator />
          <DropdownItem icon={filial.ativa ? PowerOff : Power} danger={filial.ativa} onSelect={() => onAlterarStatus(filial)}>
            {filial.ativa ? 'Desativar' : 'Reativar'}
          </DropdownItem>
        </>
      )}
    </DropdownMenu>
  )
}

function NomeFilial({ filial, onDetalhes }) {
  return (
    <button
      type="button"
      onClick={() => onDetalhes(filial)}
      className="rounded text-left font-medium text-fg hover:underline focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-primary/25"
    >
      {filial.nome}
    </button>
  )
}

const cnpjOuAviso = (cnpj) => (cnpj ? mascararCnpj(cnpj) : <span className="font-sans text-fg-subtle">CNPJ não cadastrado</span>)

/**
 * Filiais: cartões no celular; tabela a partir do tablet, com as ações fixas à direita.
 */
export function TabelaFiliais({ filiais, ...acoes }) {
  return (
    <>
      <ul className="divide-y divide-line md:hidden">
        {filiais.map((filial) => (
          <li key={filial.id} className={cn('flex items-start gap-2 px-4 py-3 text-[13px]', !filial.ativa && 'text-fg-muted')}>
            <div className="min-w-0 flex-1">
              <p className="flex items-center gap-2">
                <span className="rounded bg-surface-muted px-1.5 py-0.5 font-mono text-xs font-medium text-fg">{filial.sigla}</span>
                <NomeFilial filial={filial} onDetalhes={acoes.onDetalhes} />
              </p>
              <p className="mt-1 text-xs text-fg-muted">
                {filial.cidade}/{filial.uf} · {formatarNumero(filial.totalDocumentos)} documentos
              </p>
              <p className="mt-0.5 font-mono text-xs">{cnpjOuAviso(filial.cnpj)}</p>
              <div className="mt-2">
                <StatusCadastroBadge ativo={filial.ativa} feminino />
              </div>
            </div>
            <AcoesFilial filial={filial} {...acoes} />
          </li>
        ))}
      </ul>

      <div className="relative hidden overflow-x-auto md:block">
        <table className="w-full min-w-[720px] text-[13px]">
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
            {filiais.map((filial) => (
              <tr
                key={filial.id}
                className={cn(
                  'border-b border-line transition-colors last:border-0 hover:bg-surface-muted/50',
                  !filial.ativa && 'text-fg-muted',
                )}
              >
                <td className="py-3 pl-5 pr-4">
                  <NomeFilial filial={filial} onDetalhes={acoes.onDetalhes} />
                </td>
                <td className="px-4 py-3">
                  <span className="rounded bg-surface-muted px-1.5 py-0.5 font-mono text-xs font-medium text-fg">{filial.sigla}</span>
                </td>
                <td className="whitespace-nowrap px-4 py-3 font-mono text-[12.5px]">{cnpjOuAviso(filial.cnpj)}</td>
                <td className="whitespace-nowrap px-4 py-3">
                  {filial.cidade}/{filial.uf}
                </td>
                <td className="px-4 py-3 tabular-nums">{formatarNumero(filial.totalDocumentos)}</td>
                <td className="px-4 py-3">
                  <StatusCadastroBadge ativo={filial.ativa} feminino />
                </td>
                <td className="sticky right-0 bg-surface py-3 pl-2 pr-5 text-right">
                  <AcoesFilial filial={filial} {...acoes} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  )
}
