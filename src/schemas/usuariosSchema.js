import { z } from 'zod'

/** Cadastro de usuários. As mesmas regras são validadas de novo pelo servidor. */

const senhaForte = (valor) => valor.length >= 8 && /[A-Za-z]/.test(valor) && /\d/.test(valor)
export const REGRA_SENHA = 'Ao menos 8 caracteres, com letras e números.'

const base = {
  nome: z.string().trim().min(1, 'Informe o nome.').min(2, 'Use ao menos 2 caracteres.').max(120, 'Use no máximo 120 caracteres.'),
  email: z.string().trim().min(1, 'Informe o e-mail.').email('E-mail inválido.'),
  cargo: z.string().trim().max(80, 'Use no máximo 80 caracteres.'),
  perfil: z.enum(['administrador', 'administrativo'], { error: 'Selecione o perfil.' }),
}

/** Criação: a senha inicial é obrigatória (a pessoa troca no primeiro acesso). */
export const novoUsuarioSchema = z.object({
  ...base,
  senha: z.string().refine(senhaForte, REGRA_SENHA),
})

/** Edição: a senha só é informada para redefini-la. */
export const edicaoUsuarioSchema = z.object({
  ...base,
  senha: z.string().refine((valor) => !valor || senhaForte(valor), REGRA_SENHA),
})

export const PERFIS = [
  {
    valor: 'administrativo',
    rotulo: 'Administrativo',
    descricao: 'Registra notas e lotes, confere, classifica e consulta.',
  },
  {
    valor: 'administrador',
    rotulo: 'Administrador',
    descricao: 'Tudo, inclusive cadastros, contratos, layout da renomeação e usuários.',
  },
]
