import { useState } from 'react'
import { MailCheck, Send } from 'lucide-react'
import { Link, Navigate } from 'react-router'
import { Button } from '../components/ui/Button.jsx'
import { Field } from '../components/ui/Field.jsx'
import { Input } from '../components/ui/Input.jsx'
import { TelaConta } from '../features/conta/TelaConta.jsx'
import { useAuth } from '../hooks/useAuth.js'
import { ErroDeNegocio } from '../services/api/erros.js'
import * as remoto from '../services/remoto/index.js'

/** Pede o link de redefinição de senha por e-mail (modo servidor). */
export default function EsqueciSenha() {
  const { modoServidor } = useAuth()
  const [email, setEmail] = useState('')
  const [erro, setErro] = useState(null)
  const [enviando, setEnviando] = useState(false)
  const [resposta, setResposta] = useState(null)

  if (!modoServidor) return <Navigate to="/" replace />

  async function enviar(evento) {
    evento.preventDefault()
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email.trim())) {
      setErro('Informe um e-mail válido.')
      return
    }
    setEnviando(true)
    setErro(null)
    try {
      setResposta((await remoto.pedirRedefinicaoSenha(email.trim())).mensagem)
    } catch (falha) {
      setErro(falha instanceof ErroDeNegocio ? falha.message : 'Não foi possível enviar. Tente novamente.')
    } finally {
      setEnviando(false)
    }
  }

  const voltar = (
    <Link to="/login" className="font-medium text-primary hover:underline">
      Voltar para o login
    </Link>
  )

  if (resposta) {
    return (
      <TelaConta titulo="Verifique o seu e-mail" rodape={voltar}>
        <p role="status" className="mt-4 flex items-start gap-2.5 rounded-md bg-success-soft px-3 py-2.5 text-[13px] text-success-fg">
          <MailCheck className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          {resposta}
        </p>
        <p className="mt-3 text-xs text-fg-muted">
          O link vale por 30 minutos e uma única vez. Não chegou? Confira a caixa de spam ou peça de novo em alguns
          minutos.
        </p>
      </TelaConta>
    )
  }

  return (
    <TelaConta
      titulo="Esqueceu a senha?"
      descricao="Informe o seu e-mail. Enviaremos um link para você criar uma senha nova."
      rodape={voltar}
    >
      <form noValidate onSubmit={enviar} className="mt-5 space-y-4">
        <Field label="E-mail" htmlFor="esqueci-email" error={erro}>
          <Input
            id="esqueci-email"
            type="email"
            autoComplete="username"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            invalid={Boolean(erro)}
            aria-describedby="esqueci-email-msg"
            autoFocus
          />
        </Field>
        <Button type="submit" className="w-full" loading={enviando}>
          {!enviando && <Send />}
          Enviar link
        </Button>
      </form>
    </TelaConta>
  )
}
