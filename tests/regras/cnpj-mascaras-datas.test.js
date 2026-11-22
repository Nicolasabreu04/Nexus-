import { describe, expect, it } from 'vitest'
import { brParaIso, dataBrValida, isoParaBr } from '../../src/utils/datas.js'
import { mascararCnpj, mascararData, normalizarCnpj, somenteDigitos } from '../../src/utils/masks.js'
import { validarCnpj } from '../../src/utils/validators.js'

describe('validarCnpj', () => {
  it('aceita CNPJ numérico válido, com ou sem máscara', () => {
    expect(validarCnpj('11.222.333/0001-81')).toBe(true)
    expect(validarCnpj('11222333000181')).toBe(true)
  })

  it('trata o caso em que o resto da divisão é menor que 2 (dígito verificador 0)', () => {
    expect(validarCnpj('11.222.333/0005-05')).toBe(true) // 1º dígito = 0
    expect(validarCnpj('11.222.333/0018-20')).toBe(true) // 2º dígito = 0
    expect(validarCnpj('11.222.333/0005-15')).toBe(false)
  })

  it('aceita o CNPJ alfanumérico (Receita Federal, julho/2026), inclusive em minúsculas', () => {
    expect(validarCnpj('12.ABC.345/01DE-35')).toBe(true)
    expect(validarCnpj('12.abc.345/01de-35')).toBe(true)
  })

  it('recusa dígitos verificadores errados', () => {
    expect(validarCnpj('11.222.333/0001-82')).toBe(false)
    expect(validarCnpj('12.ABC.345/01DE-36')).toBe(false)
  })

  it('recusa sequências repetidas, tamanho errado e letras nos dígitos verificadores', () => {
    expect(validarCnpj('11.111.111/1111-11')).toBe(false)
    expect(validarCnpj('11.222.333/0001')).toBe(false)
    expect(validarCnpj('12.ABC.345/01DE-3A')).toBe(false)
    expect(validarCnpj('')).toBe(false)
  })
})

describe('máscaras', () => {
  it('aplica a máscara de CNPJ progressivamente', () => {
    expect(mascararCnpj('11')).toBe('11')
    expect(mascararCnpj('11222')).toBe('11.222')
    expect(mascararCnpj('11222333000181')).toBe('11.222.333/0001-81')
    expect(mascararCnpj('12abc34501de35')).toBe('12.ABC.345/01DE-35')
  })

  it('normaliza e limita o CNPJ a 14 caracteres', () => {
    expect(normalizarCnpj('11.222.333/0001-81999')).toBe('11222333000181')
  })

  it('aplica a máscara de data e mantém só dígitos', () => {
    expect(mascararData('30112026')).toBe('30/11/2026')
    expect(mascararData('3011')).toBe('30/11')
    expect(somenteDigitos('NF 12.345-6')).toBe('123456')
  })
})

describe('datas', () => {
  it('converte DD/MM/AAAA ↔ AAAA-MM-DD', () => {
    expect(brParaIso('30/11/2026')).toBe('2026-11-30')
    expect(isoParaBr('2026-11-30')).toBe('30/11/2026')
  })

  it('recusa datas inexistentes, incompletas ou fora de 2000–2099', () => {
    expect(brParaIso('31/02/2026')).toBeNull()
    expect(brParaIso('30/11/26')).toBeNull()
    expect(brParaIso('01/01/1999')).toBeNull()
    expect(dataBrValida('29/02/2028')).toBe(true) // ano bissexto
    expect(dataBrValida('29/02/2027')).toBe(false)
  })
})
