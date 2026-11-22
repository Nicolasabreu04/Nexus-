import { describe, expect, it } from 'vitest'
import { EXEMPLO_NOMENCLATURA, MODELO_NOMENCLATURA_PADRAO } from '../../src/models/nomenclatura.js'
import { modeloNomenclaturaSchema } from '../../src/schemas/nomenclaturaSchema.js'
import {
  descreverLayout,
  gerarNomenclatura,
  juntarSegmentos,
  montarPastaDestino,
  montarSegmentosNomenclatura,
  normalizarSegmento,
  padronizarFornecedor,
} from '../../src/utils/nomenclatura.js'

const EXEMPLO_ENEL = {
  filial: 'SEDE',
  numeroNf: '987654',
  fornecedor: 'ENEL',
  departamento: 'ADM',
  tipoReferencia: 'CTT',
  numeroReferencia: '12345',
  pagamento: 'DB',
  vencimento: '2026-12-15',
}

describe('padrão oficial (exemplos do enunciado)', () => {
  it('gera SSA-NF123456-FRAPORT-OPE-OC987654-BB-30.11.2026.pdf', () => {
    expect(gerarNomenclatura({ ...EXEMPLO_NOMENCLATURA, extensao: 'pdf' })).toBe(
      'SSA-NF123456-FRAPORT-OPE-OC987654-BB-30.11.2026.pdf',
    )
  })

  it('gera SEDE-NF987654-ENEL-ADM-CTT12345-DB-15.12.2026.pdf', () => {
    expect(gerarNomenclatura({ ...EXEMPLO_ENEL, extensao: 'pdf' })).toBe('SEDE-NF987654-ENEL-ADM-CTT12345-DB-15.12.2026.pdf')
  })

  it('prevê a pasta /DOCUMENTOS/{AREA}/{FILIAL}/', () => {
    expect(montarPastaDestino({ departamento: 'OPE', filial: 'SSA' })).toBe('/DOCUMENTOS/OPE/SSA/')
    expect(montarPastaDestino({})).toBe('/DOCUMENTOS/—/—/')
  })

  it('mostra moldes para as partes ainda não preenchidas (prévia em tempo real)', () => {
    const segmentos = montarSegmentosNomenclatura({ filial: 'SSA', tipoReferencia: 'CTT' })
    expect(juntarSegmentos(segmentos, 'pdf')).toBe('SSA-NF000000-FORNECEDOR-AREA-CTT000000-PG-DD.MM.AAAA.pdf')
    expect(segmentos.filter((s) => s.valor)).toHaveLength(1)
  })
})

describe('padronização do fornecedor', () => {
  it('remove acentos, espaços e símbolos', () => {
    expect(normalizarSegmento('Fraport Brasil S.A.')).toBe('FRAPORTBRASILSA')
    expect(normalizarSegmento('Licenças & Serviços')).toBe('LICENCASSERVICOS')
  })

  it('usa o nome padronizado do cadastro quando o fornecedor é conhecido', () => {
    const cadastro = [{ nome: 'Fraport', nomePadronizado: 'FRAPORT' }]
    expect(padronizarFornecedor('fraport', cadastro)).toMatchObject({ nomePadronizado: 'FRAPORT' })
    expect(padronizarFornecedor('Outro Fornecedor', cadastro)).toEqual({ nomePadronizado: 'OUTROFORNECEDOR', cadastro: null })
  })
})

describe('layout configurável da renomeação', () => {
  const layout = {
    ...MODELO_NOMENCLATURA_PADRAO,
    segmentos: ['departamento', 'filial', 'fornecedor', 'numeroNf', 'vencimento'],
    separador: '_',
    prefixoNf: '',
    formatoVencimento: 'AAAAMMDD',
  }

  it('respeita ordem, partes, separador, prefixo e formato da data', () => {
    expect(gerarNomenclatura({ ...EXEMPLO_NOMENCLATURA, extensao: 'xml' }, layout)).toBe('OPE_SSA_FRAPORT_123456_20261130.xml')
    expect(descreverLayout(layout)).toBe('{ÁREA}_{FILIAL}_{FORNECEDOR}_{NÚMERO}_AAAAMMDD.ext')
  })

  it('aceita os demais formatos de data', () => {
    for (const [formato, esperado] of [
      ['DD-MM-AAAA', '30-11-2026'],
      ['DD.MM.AA', '30.11.26'],
      ['AAAA-MM-DD', '2026-11-30'],
    ]) {
      const nome = gerarNomenclatura({ ...EXEMPLO_NOMENCLATURA, extensao: 'pdf' }, { ...layout, formatoVencimento: formato })
      expect(nome.endsWith(`${esperado}.pdf`)).toBe(true)
    }
  })

  it('exige número da NF e fornecedor e recusa partes repetidas', () => {
    const base = { separador: '-', prefixoNf: 'NF', formatoVencimento: 'DD.MM.AAAA' }
    expect(modeloNomenclaturaSchema.safeParse({ ...base, segmentos: ['filial', 'numeroNf'] }).success).toBe(false)
    expect(modeloNomenclaturaSchema.safeParse({ ...base, segmentos: ['numeroNf', 'fornecedor', 'numeroNf'] }).success).toBe(false)
    expect(modeloNomenclaturaSchema.safeParse({ ...base, segmentos: ['numeroNf', 'fornecedor'] }).success).toBe(true)
    expect(modeloNomenclaturaSchema.safeParse({ ...base, prefixoNf: 'nf1', segmentos: ['numeroNf', 'fornecedor'] }).success).toBe(false)
  })
})
