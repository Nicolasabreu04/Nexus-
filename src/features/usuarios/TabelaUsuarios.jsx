import { MoreHorizontal, Pencil, Power, PowerOff } from 'lucide-react'
import { StatusCadastroBadge } from '../../components/cadastros/StatusCadastroBadge.jsx'
import { Avatar } from '../../components/ui/Avatar.jsx'
import { Badge } from '../../components/ui/Badge.jsx'
import { Button } from '../../components/ui/Button.jsx'
import { DropdownItem, DropdownMenu, DropdownSeparator } from '../../components/ui/DropdownMenu.jsx'
import { cn } from '../../utils/cn.js'
import { formatarDataHora } from '../../utils/formatters.js'

const COLUNAS = ['Nome', 'Perfil', 'Último acesso', 'Situação']

function Perfil({ perfil }) {
  return perfil === 'administrador' ? <Badge tone="info">Administrador</Badge> : <Badge>Administrativo</Badge>
}

function Acoes({ usuario, ehVoce, onEditar, onAlterarStatus }) {
  return (
    <DropdownMenu
      flutuante
      className="min-w-44"
      trigger={(props) => (
        <Button {...props} variant="ghost" size="icon" aria-label={`Ações do usuário ${usuario.nome}`}>
          <MoreHorizontal />
        </Button>
      )}
    >
      <DropdownItem icon={Pencil} onSelect={() => onEditar(usuario)}>
        Editar ou redefinir senha
      </DropdownItem>
      {!ehVoce && (
        <>
          <DropdownSeparator />
          <DropdownItem icon={usuario.ativo ? PowerOff : Power} danger={usuario.ativo} onSelect={() => onAlterarStatus(usuario)}>
            {usuario.ativo ? 'Desativar' : 'Reativar'}
          </DropdownItem>
        </>
      )}
    </DropdownMenu>
  )
}

function Identificacao({ usuario, ehVoce }) {
  return (
    <div className="flex min-w-0 items-center gap-3">
      <Avatar nome={usuario.nome} size="sm" />
      <div className="min-w-0">
        <p className="truncate font-medium text-fg">
          {usuario.nome}
          {ehVoce && <span className="ml-1.5 text-xs font-normal text-fg-muted">(você)</span>}
        </p>
        <p className="truncate text-xs text-fg-muted">
          {usuario.email}
          {usuario.cargo && ` · ${usuario.cargo}`}
        </p>
      </div>
    </div>
  )
}

const ultimoAcesso = (usuario) =>
  usuario.deveTrocarSenha ? (
    <span className="text-warning-fg">Aguardando primeiro acesso</span>
  ) : usuario.ultimoAcessoEm ? (
    formatarDataHora(usuario.ultimoAcessoEm)
  ) : (
    '—'
  )

/** Usuários: cartões no celular; tabela a partir do tablet. */
export function TabelaUsuarios({ usuarios, idLogado, ...acoes }) {
  return (
    <>
      <ul className="divide-y divide-line md:hidden">
        {usuarios.map((usuario) => (
          <li key={usuario.id} className={cn('flex items-start gap-2 px-4 py-3 text-[13px]', !usuario.ativo && 'opacity-70')}>
            <div className="min-w-0 flex-1 space-y-2">
              <Identificacao usuario={usuario} ehVoce={usuario.id === idLogado} />
              <div className="flex flex-wrap items-center gap-2 text-xs text-fg-muted">
                <Perfil perfil={usuario.perfil} />
                <StatusCadastroBadge ativo={usuario.ativo} />
                {ultimoAcesso(usuario)}
              </div>
            </div>
            <Acoes usuario={usuario} ehVoce={usuario.id === idLogado} {...acoes} />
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
            {usuarios.map((usuario) => (
              <tr
                key={usuario.id}
                className={cn('border-b border-line last:border-0 hover:bg-surface-muted/50', !usuario.ativo && 'text-fg-muted')}
              >
                <td className="py-3 pl-5 pr-4">
                  <Identificacao usuario={usuario} ehVoce={usuario.id === idLogado} />
                </td>
                <td className="px-4 py-3">
                  <Perfil perfil={usuario.perfil} />
                </td>
                <td className="whitespace-nowrap px-4 py-3 tabular-nums text-fg-muted">{ultimoAcesso(usuario)}</td>
                <td className="px-4 py-3">
                  <StatusCadastroBadge ativo={usuario.ativo} />
                </td>
                <td className="sticky right-0 bg-surface py-3 pl-2 pr-5 text-right">
                  <Acoes usuario={usuario} ehVoce={usuario.id === idLogado} {...acoes} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  )
}
