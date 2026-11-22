import { FileSearch, MoreHorizontal, Pencil, Power, PowerOff } from 'lucide-react'
import { StatusCadastroBadge } from '../../components/cadastros/StatusCadastroBadge.jsx'
import { Button } from '../../components/ui/Button.jsx'
import { DropdownItem, DropdownMenu, DropdownSeparator } from '../../components/ui/DropdownMenu.jsx'
import { cn } from '../../utils/cn.js'
import { formatarNumero } from '../../utils/formatters.js'
import { mascararCnpj } from '../../utils/masks.js'

const COLUNAS = ['Nome da filial', 'Sigla', 'CNPJ', 'Localidade', 'Documentos', 'Status']

/** Tabela de filiais com o menu de ações de cada linha. */
export function TabelaFiliais({ filiais, onEditar, onDetalhes, onAlterarStatus }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[760px] text-[13px]">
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
          {filiais.map((filial) => (
            <tr
              key={filial.id}
              className={cn(
                'border-b border-line transition-colors last:border-0 hover:bg-surface-muted/50',
                !filial.ativa && 'text-fg-muted',
              )}
            >
              <td className="py-3 pl-5 pr-4">
                <button
                  type="button"
                  onClick={() => onDetalhes(filial)}
                  className="rounded text-left font-medium text-fg hover:underline focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-primary/25"
                >
                  {filial.nome}
                </button>
              </td>
              <td className="px-4 py-3">
                <span className="rounded bg-surface-muted px-1.5 py-0.5 font-mono text-xs font-medium text-fg">{filial.sigla}</span>
              </td>
              <td className="whitespace-nowrap px-4 py-3 font-mono text-[12.5px]">
                {filial.cnpj ? mascararCnpj(filial.cnpj) : <span className="font-sans text-fg-subtle">Não cadastrado</span>}
              </td>
              <td className="px-4 py-3">
                {filial.cidade}/{filial.uf}
              </td>
              <td className="px-4 py-3 tabular-nums">{formatarNumero(filial.totalDocumentos)}</td>
              <td className="px-4 py-3">
                <StatusCadastroBadge ativo={filial.ativa} feminino />
              </td>
              <td className="py-3 pr-5 text-right">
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
                  <DropdownItem icon={Pencil} onSelect={() => onEditar(filial)}>
                    Editar
                  </DropdownItem>
                  <DropdownSeparator />
                  <DropdownItem icon={filial.ativa ? PowerOff : Power} danger={filial.ativa} onSelect={() => onAlterarStatus(filial)}>
                    {filial.ativa ? 'Desativar' : 'Reativar'}
                  </DropdownItem>
                </DropdownMenu>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
