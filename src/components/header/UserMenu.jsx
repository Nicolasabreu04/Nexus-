import { KeyRound, LogOut, Monitor, Moon, Settings, Sun } from 'lucide-react'
import { useNavigate } from 'react-router'
import { useAuth } from '../../hooks/useAuth.js'
import { useTheme } from '../../hooks/useTheme.js'
import { iniciais } from '../../utils/iniciais.js'
import { Avatar } from '../ui/Avatar.jsx'
import { DropdownItem, DropdownMenu, DropdownSeparator } from '../ui/DropdownMenu.jsx'
import { SegmentedControl } from '../ui/SegmentedControl.jsx'

const OPCOES_TEMA = [
  { value: 'light', label: 'Claro', icon: Sun },
  { value: 'dark', label: 'Escuro', icon: Moon },
  { value: 'system', label: 'Sistema', icon: Monitor },
]

/** Avatar do header com dados do usuário, tema, configurações e sair. */
export function UserMenu({ onLogout, onTrocarSenha }) {
  const { usuario, modoServidor, administrador } = useAuth()
  const { theme, setTheme } = useTheme()
  const navigate = useNavigate()

  return (
    <DropdownMenu
      className="w-64"
      trigger={(props) => (
        <button
          type="button"
          aria-label={`${iniciais(usuario.nome)}: menu do usuário`}
          className="rounded-full transition-opacity hover:opacity-85 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          {...props}
        >
          <Avatar nome={usuario.nome} />
        </button>
      )}
    >
      <div className="px-2.5 py-2">
        <p className="truncate text-[13px] font-semibold text-fg">{usuario.nome}</p>
        <p className="truncate text-xs text-fg-muted">{usuario.email}</p>
        {modoServidor && (
          <p className="mt-1 text-[11px] font-medium text-primary">{administrador ? 'Administrador' : 'Administrativo'}</p>
        )}
      </div>
      <DropdownSeparator />
      <div className="px-2.5 py-2">
        <p className="mb-1.5 text-[11px] font-medium uppercase tracking-wider text-fg-subtle">Tema</p>
        <SegmentedControl
          aria-label="Tema da interface"
          size="sm"
          options={OPCOES_TEMA}
          value={theme}
          onChange={setTheme}
          className="flex w-full"
        />
      </div>
      <DropdownSeparator />
      <DropdownItem icon={Settings} onSelect={() => navigate('/configuracoes')}>
        Configurações
      </DropdownItem>
      {modoServidor && (
        <DropdownItem icon={KeyRound} onSelect={onTrocarSenha}>
          Alterar senha
        </DropdownItem>
      )}
      <DropdownItem icon={LogOut} onSelect={onLogout} danger>
        Sair
      </DropdownItem>
    </DropdownMenu>
  )
}
