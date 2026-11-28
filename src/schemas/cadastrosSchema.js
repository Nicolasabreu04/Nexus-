import { z } from 'zod'
import { SIGLAS_UF } from '../models/ufs.js'
import { validarCnpj } from '../utils/validators.js'

/**
 * Validação dos formulários de cadastro (filiais e fornecedores).
 * Regras que dependem dos dados já cadastrados (sigla/CNPJ repetidos) ficam no
 * serviço — no futuro, no backend.
 */

const texto = (rotulo, minimo, maximo) =>
  z
    .string()
    .trim()
    .min(1, `Informe ${rotulo}.`)
    .min(minimo, `Use ao menos ${minimo} caracteres.`)
    .max(maximo, `Use no máximo ${maximo} caracteres.`)

const cnpjOpcional = z
  .string()
  .trim()
  .refine((cnpj) => !cnpj || validarCnpj(cnpj), 'CNPJ inválido. Confira os dígitos.')

export const filialSchema = z.object({
  nome: texto('o nome da filial', 2, 80),
  sigla: z
    .string()
    .trim()
    .min(1, 'Informe a sigla.')
    .regex(/^[A-Z0-9]{2,6}$/, 'Use de 2 a 6 letras ou números, sem espaços (ex.: SSA).'),
  cnpj: cnpjOpcional,
  cidade: texto('a cidade', 2, 60),
  uf: z.enum(SIGLAS_UF, { error: 'Selecione o estado.' }),
})

export const VALORES_INICIAIS_FILIAL = { nome: '', sigla: '', cnpj: '', cidade: '', uf: '' }

export const fornecedorSchema = z.object({
  nome: texto('o nome do fornecedor', 2, 120),
  nomePadronizado: z
    .string()
    .trim()
    .min(1, 'Informe o nome padronizado.')
    .regex(/^[A-Z0-9]{2,20}$/, 'Use de 2 a 20 letras maiúsculas ou números, sem espaços (ex.: FRAPORT).'),
  cnpj: cnpjOpcional,
  /** Contrato do fornecedor: quando cadastrado, entra automaticamente como referência (CTT) das notas. */
  numeroContrato: z
    .string()
    .trim()
    .optional()
    .refine((numero) => !numero || /^\d{1,12}$/.test(numero), 'Use apenas números (até 12 dígitos).'),
})

export const VALORES_INICIAIS_FORNECEDOR = { nome: '', nomePadronizado: '', cnpj: '', numeroContrato: '' }
