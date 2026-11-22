import { z } from 'zod'
import { brParaIso, dataBrValida } from '../utils/datas.js'

/**
 * Conferência de um documento já recebido (pendente, em conferência ou com inconsistência):
 * os campos de classificação que geram o nome final. Mesmas regras da Nova Nota Fiscal.
 */
export const classificacaoSchema = z.object({
  filial: z.string().trim().min(1, 'Selecione a filial de destino.'),
  departamento: z.enum(['ADM', 'OPE', 'TI'], { error: 'Selecione o departamento responsável.' }),
  tipoReferencia: z.enum(['OC', 'CTT'], { error: 'Selecione o tipo de referência.' }),
  numeroReferencia: z
    .string()
    .trim()
    .min(1, 'Informe o número da referência.')
    .regex(/^\d{1,12}$/, 'Use apenas números.'),
  pagamento: z.enum(['BB', 'DB'], { error: 'Selecione a forma de pagamento.' }),
  vencimento: z
    .string()
    .trim()
    .min(1, 'Informe a data de vencimento.')
    .refine(dataBrValida, 'Data inválida. Use o formato DD/MM/AAAA.'),
})

/** Valores do formulário (texto) → dados do documento (vencimento em ISO). */
export const paraDadosDeClassificacao = (valores) => ({ ...valores, vencimento: brParaIso(valores.vencimento) })

/** Observação obrigatória ao registrar uma inconsistência. */
export const inconsistenciaSchema = z.object({
  observacao: z
    .string()
    .trim()
    .min(5, 'Descreva o problema encontrado (ao menos 5 caracteres).')
    .max(200, 'Use no máximo 200 caracteres.'),
})
