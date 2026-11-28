import { useState } from 'react'
import { toast } from 'sonner'
import { Field } from '../../components/ui/Field.jsx'
import { Input } from '../../components/ui/Input.jsx'
import { useAuth } from '../../hooks/useAuth.js'
import { ErroDeNegocio } from '../../services/api/erros.js'

const REGRA = 'Ao menos 8 caracteres, com letras e números.'

/**
 * Troca da própria senha. As regras são as mesmas do servidor, que valida de novo.
 * Os outros computadores em que o usuário estiver conectado são desconectados.
 */
export function FormularioTrocaSenha({ id, onConcluir }) {
  const { trocarSenha } = useAuth()
  const [valores, setValores] = useState({ senhaAtual: '', novaSenha: '', confirmacao: '' })
  const [erros, setErros] = useState({})
  const [salvando, setSalvando] = useState(false)

  const alterar = (campo) => (evento) => setValores((v) => ({ ...v, [campo]: evento.target.value }))

  async function enviar(evento) {
    evento.preventDefault()
    const novos = {}
    if (!valores.senhaAtual) novos.senhaAtual = 'Informe a senha atual.'
    if (valores.novaSenha.length < 8 || !/[A-Za-z]/.test(valores.novaSenha) || !/\d/.test(valores.novaSenha)) {
      novos.novaSenha = REGRA
    }
    if (valores.confirmacao !== valores.novaSenha) novos.confirmacao = 'As senhas não são iguais.'
    setErros(novos)
    if (Object.keys(novos).length) return

    setSalvando(true)
    try {
      await trocarSenha(valores.senhaAtual, valores.novaSenha)
      toast.success('Senha alterada.', { description: 'Os outros computadores conectados precisarão entrar de novo.' })
      onConcluir?.()
    } catch (erro) {
      if (erro instanceof ErroDeNegocio && erro.campo) setErros({ [erro.campo]: erro.message })
      else toast.error('Não foi possível alterar a senha', { description: erro.message })
    } finally {
      setSalvando(false)
    }
  }

  const campo = (nome, rotulo, autoComplete, hint) => (
    <Field label={rotulo} htmlFor={`${id}-${nome}`} error={erros[nome]} hint={hint} required>
      <Input
        id={`${id}-${nome}`}
        type="password"
        autoComplete={autoComplete}
        value={valores[nome]}
        onChange={alterar(nome)}
        invalid={Boolean(erros[nome])}
        aria-describedby={`${id}-${nome}-msg`}
      />
    </Field>
  )

  return (
    <form id={id} noValidate onSubmit={enviar} className="space-y-4" aria-busy={salvando}>
      {campo('senhaAtual', 'Senha atual', 'current-password')}
      {campo('novaSenha', 'Nova senha', 'new-password', REGRA)}
      {campo('confirmacao', 'Repita a nova senha', 'new-password')}
    </form>
  )
}
