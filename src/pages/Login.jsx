import { useState } from 'react'
import { Eye, EyeOff, LogIn, ShieldAlert } from 'lucide-react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router'
import { Logo } from '../components/brand/Logo.jsx'
import { Button } from '../components/ui/Button.jsx'
import { Field } from '../components/ui/Field.jsx'
import { Input } from '../components/ui/Input.jsx'
import { useAuth } from '../hooks/useAuth.js'
import { usePreferencias } from '../hooks/usePreferencias.js'
import { PrimeiroAcesso } from '../features/conta/PrimeiroAcesso.jsx'
import { useServico } from '../hooks/useServico.js'
import { ErroDeNegocio } from '../services/api/erros.js'
import * as remoto from '../services/remoto/index.js'

const semServidor = () => Promise.resolve(null)

/**
 * Tela de login (modo servidor). No modo offline não há login: vai direto ao sistema.
 * Sem nenhum usuário cadastrado, mostra o primeiro acesso (criar a conta do administrador).
 */
export default function Login() {
  const { autenticado, entrar, motivoSaida, modoServidor } = useAuth()
  const { preferencias } = usePreferencias()
  const navigate = useNavigate()
  const location = useLocation()
  const destino = location.state?.de ?? '/'

  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [mostrarSenha, setMostrarSenha] = useState(false)
  const [erro, setErro] = useState(null)
  const [entrando, setEntrando] = useState(false)
  // Sistema sem nenhum usuário: mostra a criação da conta do administrador.
  const situacao = useServico(modoServidor ? remoto.obterSituacaoSistema : semServidor)

  if (!modoServidor || autenticado) return <Navigate to={destino} replace />
  if (situacao.dados?.precisaConfigurar) return <PrimeiroAcesso />

  async function enviar(evento) {
    evento.preventDefault()
    if (!email.trim() || !senha) {
      setErro('Informe o e-mail e a senha.')
      return
    }
    setEntrando(true)
    setErro(null)
    try {
      await entrar(email.trim(), senha)
      navigate(destino, { replace: true })
    } catch (falha) {
      setErro(falha instanceof ErroDeNegocio ? falha.message : 'Não foi possível entrar. Tente novamente.')
      setSenha('')
    } finally {
      setEntrando(false)
    }
  }

  return (
    <main className="grid min-h-screen place-items-center bg-canvas px-4 py-10">
      <title>{`Entrar · ${preferencias.nomeSistema}`}</title>
      <div className="w-full max-w-sm">
        <div className="mb-6 flex justify-center">
          <Logo />
        </div>
        <div className="rounded-xl border border-line bg-surface p-6 shadow-overlay sm:p-7">
          <h1 className="text-lg font-semibold text-fg">Entrar</h1>
          <p className="mt-1 text-[13px] text-fg-muted">Use o e-mail e a senha cadastrados pelo administrador.</p>

          {motivoSaida && !erro && (
            <p className="mt-4 flex items-start gap-2 rounded-md bg-warning-soft px-3 py-2 text-xs text-warning-fg">
              <ShieldAlert className="mt-px size-3.5 shrink-0" aria-hidden="true" />
              {motivoSaida}
            </p>
          )}

          <form noValidate onSubmit={enviar} className="mt-5 space-y-4">
            <Field label="E-mail" htmlFor="login-email">
              <Input
                id="login-email"
                type="email"
                autoComplete="username"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoFocus
              />
            </Field>
            <Field label="Senha" htmlFor="login-senha">
              <div className="relative">
                <Input
                  id="login-senha"
                  type={mostrarSenha ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={senha}
                  onChange={(e) => setSenha(e.target.value)}
                  className="pr-10"
                />
                <button
                  type="button"
                  onClick={() => setMostrarSenha((v) => !v)}
                  aria-label={mostrarSenha ? 'Ocultar senha' : 'Mostrar senha'}
                  className="absolute inset-y-0 right-0 grid w-10 place-items-center rounded-r-md text-fg-muted hover:text-fg focus-visible:outline-2 focus-visible:outline-primary"
                >
                  {mostrarSenha ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                </button>
              </div>
            </Field>

            {erro && (
              <p role="alert" className="rounded-md bg-danger-soft px-3 py-2 text-xs font-medium text-danger-fg">
                {erro}
              </p>
            )}

            <Button type="submit" className="w-full" loading={entrando}>
              {!entrando && <LogIn />}
              {entrando ? 'Entrando…' : 'Entrar'}
            </Button>
          </form>
        </div>
        <p className="mt-4 text-center text-xs text-fg-subtle">
          <Link to="/esqueci-senha" className="font-medium text-primary hover:underline">
            Esqueceu a senha?
          </Link>
        </p>
      </div>
    </main>
  )
}
