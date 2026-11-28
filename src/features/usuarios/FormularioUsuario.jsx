import { zodResolver } from '@hookform/resolvers/zod'
import { Controller, useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { CampoTexto } from '../../components/forms/CampoTexto.jsx'
import { Field } from '../../components/ui/Field.jsx'
import { Select } from '../../components/ui/Select.jsx'
import { PERFIS, edicaoUsuarioSchema, novoUsuarioSchema } from '../../schemas/usuariosSchema.js'
import { exibirErroNoCampo } from '../../utils/formularios.js'

/** Campos da API que correspondem aos campos do formulário (para exibir o erro no lugar certo). */
const CAMPOS_DA_API = { senhaInicial: 'senha', novaSenha: 'senha' }

/** Formulário de usuário (criação e edição). */
export function FormularioUsuario({ id, usuario, onSalvar }) {
  const editando = Boolean(usuario)
  const form = useForm({
    resolver: zodResolver(editando ? edicaoUsuarioSchema : novoUsuarioSchema),
    mode: 'onTouched',
    defaultValues: {
      nome: usuario?.nome ?? '',
      email: usuario?.email ?? '',
      cargo: usuario?.cargo ?? '',
      perfil: usuario?.perfil ?? 'administrativo',
      senha: '',
    },
  })
  const { control } = form

  async function enviar({ senha, ...valores }) {
    const dados = editando ? { ...valores, novaSenha: senha || null } : { ...valores, senhaInicial: senha }
    try {
      await onSalvar(dados)
    } catch (erro) {
      const erroNoForm = erro?.campo ? Object.assign(erro, { campo: CAMPOS_DA_API[erro.campo] ?? erro.campo }) : erro
      if (!exibirErroNoCampo(form, erroNoForm)) {
        toast.error('Não foi possível salvar o usuário', { description: erro.message })
      }
    }
  }

  return (
    <form id={id} noValidate onSubmit={form.handleSubmit(enviar)} className="space-y-4 pb-1">
      <CampoTexto control={control} name="nome" label="Nome" autoComplete="off" required />
      <div className="grid gap-4 sm:grid-cols-2">
        <CampoTexto control={control} name="email" label="E-mail" type="email" autoComplete="off" required />
        <CampoTexto control={control} name="cargo" label="Cargo" placeholder="Opcional" autoComplete="off" />
      </div>
      <Controller
        control={control}
        name="perfil"
        render={({ field, fieldState }) => (
          <Field
            label="Perfil"
            htmlFor="usuario-perfil"
            error={fieldState.error?.message}
            hint={PERFIS.find((p) => p.valor === field.value)?.descricao}
            required
          >
            <Select id="usuario-perfil" {...field} invalid={Boolean(fieldState.error)} aria-describedby="usuario-perfil-msg">
              {PERFIS.map((p) => (
                <option key={p.valor} value={p.valor}>
                  {p.rotulo}
                </option>
              ))}
            </Select>
          </Field>
        )}
      />
      <CampoTexto
        control={control}
        name="senha"
        type="password"
        autoComplete="new-password"
        label={editando ? 'Nova senha (para redefinir)' : 'Senha inicial'}
        hint={
          editando
            ? 'Deixe em branco para manter. Se preencher, a pessoa é desconectada e troca a senha no próximo acesso.'
            : 'A pessoa troca esta senha no primeiro acesso. Ao menos 8 caracteres, com letras e números.'
        }
        required={!editando}
      />
    </form>
  )
}
