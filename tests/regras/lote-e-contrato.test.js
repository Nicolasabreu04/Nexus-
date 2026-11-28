import { describe, expect, it } from 'vitest'
import { montarIndiceCsv } from '../../src/services/exportacaoService.js'
import { contarOrigens, montarPreenchimento } from '../../src/utils/leitura/preenchimento.js'
import { crc32, criarZip } from '../../src/utils/zip.js'

const texto = (s) => new TextEncoder().encode(s)

/** Lê os nomes e conteúdos de um ZIP "store" pelo diretório central (como fazem os descompactadores). */
function lerZip(bytes) {
  const visao = new DataView(bytes.buffer)
  const fim = bytes.length - 22
  expect(visao.getUint32(fim, true)).toBe(0x06054b50)
  const total = visao.getUint16(fim + 10, true)
  let posicao = visao.getUint32(fim + 16, true)
  const arquivos = []
  for (let i = 0; i < total; i++) {
    expect(visao.getUint32(posicao, true)).toBe(0x02014b50)
    const crc = visao.getUint32(posicao + 16, true)
    const tamanho = visao.getUint32(posicao + 20, true)
    const tamanhoNome = visao.getUint16(posicao + 28, true)
    const deslocamento = visao.getUint32(posicao + 42, true)
    const nome = new TextDecoder().decode(bytes.slice(posicao + 46, posicao + 46 + tamanhoNome))
    const inicioDados = deslocamento + 30 + visao.getUint16(deslocamento + 26, true)
    const dados = bytes.slice(inicioDados, inicioDados + tamanho)
    expect(crc32(dados)).toBe(crc)
    arquivos.push({ nome, conteudo: new TextDecoder().decode(dados) })
    posicao += 46 + tamanhoNome
  }
  return arquivos
}

describe('ZIP gerado no navegador', () => {
  it('calcula o CRC-32 padrão', () => {
    expect(crc32(texto('123456789'))).toBe(0xcbf43926)
  })

  it('monta um ZIP válido, com pastas e nomes acentuados', () => {
    const zip = criarZip([
      { caminho: 'DOCUMENTOS/ADM/REC/REC-NF4521-PAPELARIA.xml', dados: texto('<NFe/>') },
      { caminho: 'índice.csv', dados: texto('a;b') },
    ])
    expect(lerZip(zip)).toEqual([
      { nome: 'DOCUMENTOS/ADM/REC/REC-NF4521-PAPELARIA.xml', conteudo: '<NFe/>' },
      { nome: 'índice.csv', conteudo: 'a;b' },
    ])
  })

  it('gera o índice para o Excel (BOM, ponto e vírgula, datas em DD/MM/AAAA)', () => {
    const csv = montarIndiceCsv([
      {
        nomeFinal: 'REC-NF1-X.pdf',
        pastaDestino: '/DOCUMENTOS/ADM/REC/',
        arquivoOriginal: { nome: 'nota; "a".pdf' },
        numeroNf: '1',
        fornecedor: 'X',
        filial: 'REC',
        departamento: 'ADM',
        tipoReferencia: 'CTT',
        numeroReferencia: '55',
        pagamento: 'BB',
        vencimento: '2026-12-15',
        status: 'processado',
      },
    ])
    expect(csv.startsWith('﻿Nome final;Pasta;')).toBe(true)
    expect(csv).toContain('REC-NF1-X.pdf;/DOCUMENTOS/ADM/REC/;"nota; ""a"".pdf";1;X;REC;ADM;CTT55;BB;15/12/2026;Processado')
  })

  it('impede que um nome de arquivo vire fórmula no Excel (injeção de fórmula)', () => {
    const csv = montarIndiceCsv([{ nomeFinal: 'X.pdf', arquivoOriginal: { nome: '=HYPERLINK("http://x")' }, status: 'processado' }])
    expect(csv).toContain(`;"'=HYPERLINK(""http://x"")";`)
  })
})

describe('referência só pelo contrato cadastrado no fornecedor', () => {
  const lido = {
    campos: { numeroNf: '4521', fornecedor: 'ENEL DISTRIBUICAO', tipoReferencia: 'OC', numeroReferencia: '4500123456' },
    nomesFornecedor: ['ENEL DISTRIBUICAO'],
  }
  const historico = [
    { fornecedor: 'ENEL', nomeFinal: 'x', recebidoEm: '2026-11-01', filial: 'SEDE', departamento: 'ADM', tipoReferencia: 'OC', numeroReferencia: '1', pagamento: 'DB', numeroNf: '1' },
  ]

  it('sem contrato cadastrado, a referência fica em branco (a OC impressa na nota é ignorada)', () => {
    const fornecedores = [{ id: 'f', nome: 'Enel', nomePadronizado: 'ENEL', ativo: true, numeroContrato: null }]
    const { campos, origens } = montarPreenchimento(lido, { fornecedores, documentos: historico })
    expect(campos.tipoReferencia).toBeUndefined()
    expect(campos.numeroReferencia).toBeUndefined()
    expect(campos.departamento).toBe('ADM') // o histórico continua sugerindo o resto
    expect(origens.departamento.origem).toBe('historico')
  })

  it('com contrato cadastrado, preenche CTT + número, marcado como vindo do cadastro', () => {
    const fornecedores = [{ id: 'f', nome: 'Enel', nomePadronizado: 'ENEL', ativo: true, numeroContrato: '12345' }]
    const { campos, origens } = montarPreenchimento(lido, { fornecedores, documentos: historico })
    expect([campos.tipoReferencia, campos.numeroReferencia]).toEqual(['CTT', '12345'])
    expect(origens.numeroReferencia.origem).toBe('cadastro')
    expect(contarOrigens(origens)).toEqual({ camposLidos: 2, camposSugeridos: 4 })
  })
})
