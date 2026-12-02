import { useState } from 'react'
import { ShieldCheck, UserPlus } from 'lucide-react'
import { useNavigate } from 'react-router'
import { Button } from '../../components/ui/Button.jsx'
import { Field } from '../../components/ui/Field.jsx'
import { Input } from '../../components/ui/Input.jsx'
import { useAuth } from '../../hooks/useAuth.js'
import { ErroDeNegocio } from '../../services/api/erros.js'
import { TelaConta } from './TelaConta.jsx'

const REGRA = 'Ao menos 8 caracteres, com letras e números.'
const senhaForte = (valor) => valor.length >= 8 && /[A-Za-z]/.test(valor) && /\d/.test(valor)

/**
 * Primeiro uso do sistema (banco sem nenhum usuário): cria a conta do administrador.
 * Depois disso esta tela some; novas contas são criadas pelo administrador em Usuários.
 */
export function PrimeiroAcesso() {
  const { criarPrimeiraConta } = useAuth()
  const navigate = useNavigate()
  const [valores, setValores] = useState({ nome: '', email: '', cargo: '', senha: '', confirmacao: '' })
  const [erros, setErros] = useState({})
  const [salvando, setSalvando] = useState(false)

  const alterar = (campo) => (evento) => setValores((v) => ({ ...v, [campo]: evento.target.value }))

  async function enviar(evento) {
    evento.preventDefault()
    const novos = {}
    if (valores.nome.trim().length < 2) novos.nome = 'Informe o seu nome.'
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(valores.email.trim())) novos.email = 'Informe um e-mail válido.'
    if (!senhaForte(valores.senha)) novos.senha = REGRA
    if (valores.confirmacao !== valores.senha) novos.confirmacao = 'As senhas não são iguais.'
    setErros(novos)
    if (Object.keys(novos).length) return

    setSalvando(true)
    try {
      await criarPrimeiraConta({
        nome: valores.nome.trim(),
        email: valores.email.trim(),
        cargo: valores.cargo.trim() || null,
        senha: valores.senha,
      })
      navigate('/', { replace: true })
    } catch (erro) {
      setErros(erro instanceof ErroDeNegocio && erro.campo ? { [erro.campo]: erro.message } : { geral: erro.message })
    } finally {
      setSalvando(false)
    }
  }

  const campo = (nome, rotulo, { tipo = 'text', autoComplete, hint, required = true } = {}) => (
    <Field label={rotulo} htmlFor={`primeiro-${nome}`} error={erros[nome]} hint={hint} required={required}>
      <Input
        id={`primeiro-${nome}`}
        type={tipo}
        autoComplete={autoComplete}
        value={valores[nome]}
        onChange={alterar(nome)}
        invalid={Boolean(erros[nome])}
        aria-describedby={`primeiro-${nome}-msg`}
      />
    </Field>
  )

  return (
    <TelaConta
      titulo="Bem-vindo ao NEXUS NF"
      descricao="O sistema ainda não tem usuários. Crie a sua conta: ela será a de administrador."
      rodape="As próximas contas são criadas por você, na tela Usuários."
    >
      <p className="mt-4 flex items-start gap-2 rounded-md bg-primary-soft px-3 py-2 text-xs text-primary">
        <ShieldCheck className="mt-px size-3.5 shrink-0" aria-hidden="true" />
        Como administrador, você cadastra filiais, fornecedores, contratos e os usuários da equipe.
      </p>
      <form noValidate onSubmit={enviar} className="mt-5 space-y-4">
        {campo('nome', 'Seu nome', { autoComplete: 'name' })}
        {campo('email', 'E-mail', { tipo: 'email', autoComplete: 'username' })}
        {campo('cargo', 'Cargo', { autoComplete: 'organization-title', hint: 'Opcional.', required: false })}
        {campo('senha', 'Senha', { tipo: 'password', autoComplete: 'new-password', hint: REGRA })}
        {campo('confirmacao', 'Repita a senha', { tipo: 'password', autoComplete: 'new-password' })}
        {erros.geral && (
          <p role="alert" className="rounded-md bg-danger-soft px-3 py-2 text-xs font-medium text-danger-fg">
            {erros.geral}
          </p>
        )}
        <Button type="submit" className="w-full" loading={salvando}>
          {!salvando && <UserPlus />}
          Criar conta e entrar
        </Button>
      </form>
    </TelaConta>
  )
}
