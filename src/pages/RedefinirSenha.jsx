import { useCallback, useState } from 'react'
import { CircleAlert, CircleCheck, KeyRound } from 'lucide-react'
import { Link, Navigate, useSearchParams } from 'react-router'
import { Button } from '../components/ui/Button.jsx'
import { Field } from '../components/ui/Field.jsx'
import { Input } from '../components/ui/Input.jsx'
import { Skeleton } from '../components/ui/Skeleton.jsx'
import { TelaConta } from '../features/conta/TelaConta.jsx'
import { useAuth } from '../hooks/useAuth.js'
import { useServico } from '../hooks/useServico.js'
import { ErroDeNegocio } from '../services/api/erros.js'
import * as remoto from '../services/remoto/index.js'

const REGRA = 'Ao menos 8 caracteres, com letras e números.'
const senhaForte = (valor) => valor.length >= 8 && /[A-Za-z]/.test(valor) && /\d/.test(valor)

const irParaLogin = (
  <Link to="/login" className="font-medium text-primary hover:underline">
    Ir para o login
  </Link>
)

/** Cria a senha nova a partir do link recebido por e-mail (?token=…). */
export default function RedefinirSenha() {
  const { modoServidor } = useAuth()
  const [params] = useSearchParams()
  const token = params.get('token') ?? ''
  const conferir = useCallback(() => remoto.verificarLinkRedefinicao(token), [token])
  const link = useServico(modoServidor ? conferir : SEM_SERVIDOR)

  const [valores, setValores] = useState({ novaSenha: '', confirmacao: '' })
  const [erros, setErros] = useState({})
  const [salvando, setSalvando] = useState(false)
  const [concluido, setConcluido] = useState(false)

  if (!modoServidor) return <Navigate to="/" replace />

  async function enviar(evento) {
    evento.preventDefault()
    const novos = {}
    if (!senhaForte(valores.novaSenha)) novos.novaSenha = REGRA
    if (valores.confirmacao !== valores.novaSenha) novos.confirmacao = 'As senhas não são iguais.'
    setErros(novos)
    if (Object.keys(novos).length) return
    setSalvando(true)
    try {
      await remoto.redefinirSenha(token, valores.novaSenha)
      setConcluido(true)
    } catch (erro) {
      setErros(erro instanceof ErroDeNegocio && erro.campo === 'novaSenha' ? { novaSenha: erro.message } : { geral: erro.message })
    } finally {
      setSalvando(false)
    }
  }

  if (concluido) {
    return (
      <TelaConta titulo="Senha alterada" rodape={irParaLogin}>
        <p role="status" className="mt-4 flex items-start gap-2.5 rounded-md bg-success-soft px-3 py-2.5 text-[13px] text-success-fg">
          <CircleCheck className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          Pronto! Entre com a sua senha nova. Por segurança, os computadores em que você estava conectado foram
          desconectados.
        </p>
      </TelaConta>
    )
  }

  if (link.carregando) {
    return (
      <TelaConta titulo="Criar senha nova">
        <Skeleton className="mt-5 h-32" />
      </TelaConta>
    )
  }

  if (link.erro || !token) {
    return (
      <TelaConta
        titulo="Link inválido"
        rodape={
          <Link to="/esqueci-senha" className="font-medium text-primary hover:underline">
            Pedir um link novo
          </Link>
        }
      >
        <p role="alert" className="mt-4 flex items-start gap-2.5 rounded-md bg-danger-soft px-3 py-2.5 text-[13px] text-danger-fg">
          <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          {link.erro?.message ?? 'Este link de redefinição é inválido.'}
        </p>
      </TelaConta>
    )
  }

  const campo = (nome, rotulo, hint) => (
    <Field label={rotulo} htmlFor={`redefinir-${nome}`} error={erros[nome]} hint={hint} required>
      <Input
        id={`redefinir-${nome}`}
        type="password"
        autoComplete="new-password"
        value={valores[nome]}
        onChange={(e) => setValores((v) => ({ ...v, [nome]: e.target.value }))}
        invalid={Boolean(erros[nome])}
        aria-describedby={`redefinir-${nome}-msg`}
      />
    </Field>
  )

  return (
    <TelaConta titulo="Criar senha nova" descricao={`Conta: ${link.dados.email}`} rodape={irParaLogin}>
      <form noValidate onSubmit={enviar} className="mt-5 space-y-4">
        {campo('novaSenha', 'Nova senha', REGRA)}
        {campo('confirmacao', 'Repita a nova senha')}
        {erros.geral && (
          <p role="alert" className="rounded-md bg-danger-soft px-3 py-2 text-xs font-medium text-danger-fg">
            {erros.geral}
          </p>
        )}
        <Button type="submit" className="w-full" loading={salvando}>
          {!salvando && <KeyRound />}
          Salvar senha nova
        </Button>
      </form>
    </TelaConta>
  )
}

const SEM_SERVIDOR = () => Promise.resolve(null)
