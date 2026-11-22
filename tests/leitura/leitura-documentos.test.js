// @vitest-environment jsdom
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { decomporChaveAcesso, encontrarChaveAcesso, formatarChaveAcesso, validarChaveAcesso } from '../../src/utils/leitura/chaveAcesso.js'
import { extrairReferencia } from '../../src/utils/leitura/comum.js'
import { extrairDadosTexto } from '../../src/utils/leitura/danfeTexto.js'
import { extrairDadosXml } from '../../src/utils/leitura/nfeXml.js'

const CHAVE = '26261111222333000181550010000045211123456783'
const xml = (texto) => new DOMParser().parseFromString(texto, 'application/xml')

describe('chave de acesso (44 dígitos)', () => {
  it('valida o dígito verificador e decompõe CNPJ e número', () => {
    expect(validarChaveAcesso(CHAVE)).toBe(true)
    expect(validarChaveAcesso(CHAVE.slice(0, 43) + '4')).toBe(false)
    expect(decomporChaveAcesso(CHAVE)).toEqual({ cnpjEmitente: '11.222.333/0001-81', modelo: '55', serie: '1', numeroNf: '4521' })
  })

  it('encontra a chave impressa em grupos de 4 no DANFE e ignora números quaisquer', () => {
    expect(encontrarChaveAcesso(`Chave de acesso\n${formatarChaveAcesso(CHAVE)}\nProtocolo`)).toBe(CHAVE)
    expect(encontrarChaveAcesso('1234 5678 9012 3456 7890 1234 5678 9012 3456 7890 1234')).toBeNull()
  })
})

describe('leitura do XML', () => {
  it('extrai todos os campos do XML demonstrativo de NF-e', () => {
    const resultado = extrairDadosXml(xml(readFileSync('exemplos/nfe-demonstrativa.xml', 'utf8')))
    expect(resultado.tipoDocumento).toBe('NF-e')
    expect(resultado.chaveAcesso).toBe(CHAVE)
    expect(resultado.campos).toEqual({
      cnpjEmitente: '11.222.333/0001-81',
      numeroNf: '4521',
      fornecedor: 'PAPELARIA',
      dataEmissao: '20/11/2026',
      cnpjDestinatario: '12.ABC.345/01DE-35',
      tipoReferencia: 'OC',
      numeroReferencia: '4500123456',
      pagamento: 'BB',
      vencimento: '15/12/2026',
    })
  })

  it('lê a conta de energia (NF3e) com contrato nas informações complementares', () => {
    const resultado = extrairDadosXml(
      xml(`<NF3e xmlns="http://www.portalfiscal.inf.br/nf3e"><infNF3e Id="NF3e0">
        <ide><nNF>778899</nNF><dhEmi>2026-11-10T08:00:00-03:00</dhEmi></ide>
        <emit><CNPJ>11222333000181</CNPJ><xNome>DISTRIBUIDORA DE ENERGIA EXEMPLO</xNome></emit>
        <gFat><dVencFat>2026-12-05</dVencFat></gFat>
        <infAdic><infCpl>Contrato nº 55123 - consumo de novembro</infCpl></infAdic>
      </infNF3e></NF3e>`),
    )
    expect(resultado.tipoDocumento).toBe('NF3e')
    expect(resultado.campos).toMatchObject({
      numeroNf: '778899',
      vencimento: '05/12/2026',
      tipoReferencia: 'CTT',
      numeroReferencia: '55123',
    })
  })

  it('avisa quando o XML não é uma nota fiscal ou não traz o vencimento', () => {
    expect(extrairDadosXml(xml('<pedido><numero>1</numero></pedido>')).avisos[0]).toMatch(/não foi reconhecido/)
    const semVencimento = extrairDadosXml(xml('<NFe><infNFe><ide><nNF>1</nNF></ide><emit><xNome>X</xNome></emit></infNFe></NFe>'))
    expect(semVencimento.avisos.join(' ')).toMatch(/vencimento/)
  })
})

describe('leitura do texto do PDF', () => {
  it('lê um DANFE pelos rótulos e pela chave de acesso', () => {
    const { campos, chaveAcesso } = extrairDadosTexto(`RECEBEMOS DE PAPELARIA EXEMPLO LTDA OS PRODUTOS
NF-e Nº 000.004.521
CHAVE DE ACESSO ${formatarChaveAcesso(CHAVE)}
DESTINATÁRIO CNPJ 12.ABC.345/01DE-35 DATA DA EMISSÃO 20/11/2026
FATURA Venc. 15/12/2026 Boleto
Pedido de compra 4500123456`)
    expect(chaveAcesso).toBe(CHAVE)
    expect(campos).toMatchObject({
      cnpjEmitente: '11.222.333/0001-81',
      numeroNf: '4521',
      fornecedor: 'PAPELARIA EXEMPLO LTDA',
      dataEmissao: '20/11/2026',
      cnpjDestinatario: '12.ABC.345/01DE-35',
      vencimento: '15/12/2026',
      pagamento: 'BB',
      numeroReferencia: '4500123456',
    })
  })

  it('avisa quando o PDF não tem texto (digitalizado)', () => {
    expect(extrairDadosTexto('   ').avisos[0]).toMatch(/OCR/)
  })

  it('reconhece ordem de compra e contrato em texto livre', () => {
    expect(extrairReferencia('OC987654')).toEqual({ tipoReferencia: 'OC', numeroReferencia: '987654' })
    expect(extrairReferencia('Ref. contrato: 555 e pedido 777')).toEqual({ tipoReferencia: 'CTT', numeroReferencia: '555' })
    expect(extrairReferencia('sem referência')).toEqual({})
  })
})
