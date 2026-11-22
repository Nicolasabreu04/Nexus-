import { isAfter, parseISO, startOfToday } from 'date-fns'
import { z } from 'zod'
import { brParaIso, dataBrValida } from '../utils/datas.js'
import { normalizarSegmento } from '../utils/nomenclatura.js'
import { validarCnpj } from '../utils/validators.js'

/**
 * Validação do formulário de Nova Nota Fiscal.
 * As mesmas regras deverão existir no backend (Pydantic) — o frontend valida
 * para dar feedback imediato, o backend valida para garantir a integridade.
 */

const obrigatorio = (mensagem) => z.string().trim().min(1, mensagem)
const DATA_INVALIDA = 'Data inválida. Use o formato DD/MM/AAAA.'

export const notaFiscalSchema = z
  .object({
    // A — Identificação da nota
    cnpjEmitente: obrigatorio('Informe o CNPJ do emitente.').refine(validarCnpj, 'CNPJ inválido. Confira os dígitos.'),
    numeroNf: obrigatorio('Informe o número da nota fiscal.').regex(/^\d{1,9}$/, 'Use apenas números (até 9 dígitos).'),
    fornecedor: obrigatorio('Informe o nome do fornecedor.').refine(
      (nome) => normalizarSegmento(nome).length >= 2,
      'O nome precisa ter ao menos 2 letras ou números.',
    ),
    dataEmissao: obrigatorio('Informe a data de emissão.')
      .refine(dataBrValida, DATA_INVALIDA)
      .refine((data) => !isAfter(parseISO(brParaIso(data) ?? '1900-01-01'), startOfToday()), 'A emissão não pode ser uma data futura.'),

    // B — Filial
    cnpjDestinatario: z
      .string()
      .trim()
      .refine((cnpj) => !cnpj || validarCnpj(cnpj), 'CNPJ inválido. Confira os dígitos.'),
    filial: obrigatorio('Selecione a filial de destino.'),

    // C — Departamento
    departamento: z.enum(['ADM', 'OPE', 'TI'], { error: 'Selecione o departamento responsável.' }),

    // D — Referência financeira
    tipoReferencia: z.enum(['OC', 'CTT'], { error: 'Selecione o tipo de referência.' }),
    numeroReferencia: obrigatorio('Informe o número da referência.').regex(/^\d{1,12}$/, 'Use apenas números.'),

    // E — Pagamento
    pagamento: z.enum(['BB', 'DB'], { error: 'Selecione a forma de pagamento.' }),

    // F — Vencimento
    vencimento: obrigatorio('Informe a data de vencimento.').refine(dataBrValida, DATA_INVALIDA),
  })
  .refine(
    ({ dataEmissao, vencimento }) => {
      const emissao = brParaIso(dataEmissao)
      const venc = brParaIso(vencimento)
      return !emissao || !venc || venc >= emissao
    },
    { path: ['vencimento'], message: 'O vencimento não pode ser anterior à emissão.' },
  )

export const VALORES_INICIAIS_NOTA = {
  cnpjEmitente: '',
  numeroNf: '',
  fornecedor: '',
  dataEmissao: '',
  cnpjDestinatario: '',
  filial: '',
  departamento: '',
  tipoReferencia: 'OC',
  numeroReferencia: '',
  pagamento: '',
  vencimento: '',
}
