import { describe, expect, it } from 'vitest'
import { converterLeituraDoServidor } from '../../src/services/leituraDocumentoService.js'

describe('leitura de PDF digitalizado feita pelo servidor (OCR)', () => {
  it('usa só os campos lidos do documento, no formato do formulário', () => {
    const resultado = converterLeituraDoServidor({
      tipoDocumento: 'DANFE',
      chaveAcesso: '26261111222333000181550010000045211123456783',
      avisos: ['PDF digitalizado: o texto foi reconhecido por OCR'],
      campos: {
        cnpjEmitente: '11222333000181',
        numeroNf: '4521',
        fornecedor: 'Papelaria (demonstrativo)',
        dataEmissao: '2026-11-20',
        vencimento: '2026-12-15',
        departamento: 'ADM',
        filial: 'REC',
        tipoReferencia: 'CTT',
        numeroReferencia: '55123',
      },
      origens: {
        cnpjEmitente: 'documento',
        numeroNf: 'documento',
        fornecedor: 'documento',
        dataEmissao: 'documento',
        vencimento: 'documento',
        departamento: 'historico',
        filial: 'documento',
        tipoReferencia: 'cadastro',
        numeroReferencia: 'cadastro',
      },
    })
    expect(resultado.campos).toEqual({
      cnpjEmitente: '11.222.333/0001-81',
      numeroNf: '4521',
      fornecedor: 'Papelaria (demonstrativo)',
      dataEmissao: '20/11/2026',
      vencimento: '15/12/2026',
    })
    expect(resultado.nomesFornecedor).toEqual(['Papelaria (demonstrativo)'])
    expect(resultado.lidoPorOcr).toBe(true)
    expect(resultado.origem).toBe('pdf')
  })
})
