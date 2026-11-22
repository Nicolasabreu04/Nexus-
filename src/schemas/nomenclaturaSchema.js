import { z } from 'zod'
import { CHAVES_SEGMENTOS, FORMATOS_VENCIMENTO, SEGMENTOS_NOMENCLATURA, SEPARADORES } from '../models/nomenclatura.js'

const OBRIGATORIOS = CHAVES_SEGMENTOS.filter((chave) => SEGMENTOS_NOMENCLATURA[chave].obrigatorio)

/** Validação do layout da renomeação. A mesma regra deverá existir no backend. */
export const modeloNomenclaturaSchema = z.object({
  segmentos: z
    .array(z.enum(CHAVES_SEGMENTOS))
    .min(2, 'Inclua ao menos duas partes.')
    .refine((lista) => new Set(lista).size === lista.length, 'Cada parte pode aparecer uma única vez.')
    .refine(
      (lista) => OBRIGATORIOS.every((chave) => lista.includes(chave)),
      'O número da NF e o fornecedor são obrigatórios: eles identificam a nota.',
    ),
  separador: z.enum(SEPARADORES.map((s) => s.valor), { error: 'Escolha um separador.' }),
  prefixoNf: z.string().regex(/^[A-Z]{0,5}$/, 'Use até 5 letras maiúsculas (ou deixe vazio).'),
  formatoVencimento: z.enum(FORMATOS_VENCIMENTO.map((f) => f.valor), { error: 'Escolha o formato da data.' }),
})
