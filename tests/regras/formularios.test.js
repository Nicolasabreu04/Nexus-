import { addDays, format } from 'date-fns'
import { describe, expect, it } from 'vitest'
import { filialSchema, fornecedorSchema } from '../../src/schemas/cadastrosSchema.js'
import { classificacaoSchema } from '../../src/schemas/classificacaoSchema.js'
import { VALORES_INICIAIS_NOTA, notaFiscalSchema } from '../../src/schemas/notaFiscalSchema.js'

const br = (data) => format(data, 'dd/MM/yyyy')
const hoje = new Date()

const NOTA_VALIDA = {
  ...VALORES_INICIAIS_NOTA,
  cnpjEmitente: '11.222.333/0001-81',
  numeroNf: '123456',
  fornecedor: 'Fraport',
  dataEmissao: br(hoje),
  filial: 'SSA',
  departamento: 'OPE',
  tipoReferencia: 'OC',
  numeroReferencia: '987654',
  pagamento: 'BB',
  vencimento: br(addDays(hoje, 10)),
}

const erros = (resultado) => Object.fromEntries(resultado.error?.issues.map((i) => [i.path.join('.'), i.message]) ?? [])

describe('formulário da Nova Nota Fiscal', () => {
  it('aceita uma nota completa e válida', () => {
    expect(notaFiscalSchema.safeParse(NOTA_VALIDA).success).toBe(true)
  })

  it('exige os campos obrigatórios', () => {
    const resultado = erros(notaFiscalSchema.safeParse(VALORES_INICIAIS_NOTA))
    for (const campo of ['cnpjEmitente', 'numeroNf', 'fornecedor', 'dataEmissao', 'filial', 'departamento', 'numeroReferencia', 'pagamento', 'vencimento']) {
      expect(resultado).toHaveProperty(campo)
    }
    expect(resultado).not.toHaveProperty('cnpjDestinatario') // opcional
  })

  it('recusa emissão no futuro e vencimento anterior à emissão', () => {
    expect(erros(notaFiscalSchema.safeParse({ ...NOTA_VALIDA, dataEmissao: br(addDays(hoje, 1)) }))).toHaveProperty('dataEmissao')
    const resultado = erros(
      notaFiscalSchema.safeParse({ ...NOTA_VALIDA, dataEmissao: br(addDays(hoje, -5)), vencimento: br(addDays(hoje, -6)) }),
    )
    expect(resultado.vencimento).toMatch(/anterior à emissão/)
  })

  it('recusa CNPJ inválido e número de NF com letras', () => {
    const resultado = erros(notaFiscalSchema.safeParse({ ...NOTA_VALIDA, cnpjEmitente: '11.222.333/0001-82', numeroNf: '12A' }))
    expect(resultado).toHaveProperty('cnpjEmitente')
    expect(resultado).toHaveProperty('numeroNf')
  })
})

describe('conferência de documento', () => {
  it('valida os campos de classificação', () => {
    const valido = { filial: 'SSA', departamento: 'TI', tipoReferencia: 'CTT', numeroReferencia: '12345', pagamento: 'DB', vencimento: '15/12/2026' }
    expect(classificacaoSchema.safeParse(valido).success).toBe(true)
    expect(erros(classificacaoSchema.safeParse({ ...valido, numeroReferencia: '', vencimento: '31/02/2026' }))).toMatchObject({
      numeroReferencia: expect.any(String),
      vencimento: expect.any(String),
    })
  })
})

describe('cadastros', () => {
  it('valida a filial (sigla, CNPJ opcional e UF)', () => {
    const valida = { nome: 'Fortaleza', sigla: 'FOR', cnpj: '', cidade: 'Fortaleza', uf: 'CE' }
    expect(filialSchema.safeParse(valida).success).toBe(true)
    expect(erros(filialSchema.safeParse({ ...valida, sigla: 'F O R', cnpj: '123', uf: 'XX' }))).toMatchObject({
      sigla: expect.any(String),
      cnpj: expect.any(String),
      uf: expect.any(String),
    })
  })

  it('valida o fornecedor (nome padronizado em maiúsculas, sem espaços)', () => {
    expect(fornecedorSchema.safeParse({ nome: 'Fraport', nomePadronizado: 'FRAPORT', cnpj: '' }).success).toBe(true)
    expect(fornecedorSchema.safeParse({ nome: 'Fraport', nomePadronizado: 'Fraport SA', cnpj: '' }).success).toBe(false)
  })
})
