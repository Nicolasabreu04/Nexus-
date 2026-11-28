import { addDays, format, subDays } from 'date-fns'
import { describe, expect, it } from 'vitest'
import { FILTROS_PADRAO, filtrarDocumentos, ordenarDocumentos } from '../../src/features/documentos/filtrosDocumentos.js'
import { agruparPorDia, resumirEventos } from '../../src/features/historico/filtrosHistorico.js'
import { sugerirPeloHistorico } from '../../src/utils/leitura/historico.js'
import { paginar } from '../../src/utils/paginacao.js'
import { dentroDoIntervalo, intervaloDoPeriodo } from '../../src/utils/periodos.js'
import { situacaoVencimento } from '../../src/utils/vencimento.js'

const hoje = new Date()
const iso = (data) => format(data, 'yyyy-MM-dd')

const doc = (extra) => ({
  id: extra.numeroNf,
  filial: 'SSA',
  fornecedor: 'FRAPORT',
  departamento: 'OPE',
  tipoReferencia: 'OC',
  pagamento: 'BB',
  status: 'processado',
  nomeFinal: `SSA-NF${extra.numeroNf}.pdf`,
  arquivoOriginal: { nome: `NF_${extra.numeroNf}.pdf` },
  recebidoEm: hoje.toISOString(),
  vencimento: iso(addDays(hoje, 20)),
  ...extra,
})

const DOCUMENTOS = [
  doc({ numeroNf: '100', status: 'pendente', vencimento: iso(addDays(hoje, 2)) }),
  doc({ numeroNf: '200', status: 'em_conferencia', filial: 'REC', departamento: 'ADM' }),
  doc({ numeroNf: '300', status: 'inconsistente', tipoReferencia: 'CTT', recebidoEm: subDays(hoje, 40).toISOString() }),
  doc({ numeroNf: '400', fornecedor: 'ENEL', pagamento: 'DB', vencimento: iso(subDays(hoje, 1)) }),
]

const filtrar = (filtros) => filtrarDocumentos(DOCUMENTOS, { ...FILTROS_PADRAO, ...filtros }, hoje).map((d) => d.numeroNf)

describe('filtros de documentos', () => {
  it('sem filtros, retorna tudo', () => expect(filtrar({})).toHaveLength(4))

  it('busca pelo número da NF', () => expect(filtrar({ q: '30' })).toEqual(['300']))

  it('combina filial, departamento, referência e pagamento', () => {
    expect(filtrar({ filial: 'REC', departamento: 'ADM' })).toEqual(['200'])
    expect(filtrar({ tipoReferencia: 'CTT' })).toEqual(['300'])
    expect(filtrar({ pagamento: 'DB' })).toEqual(['400'])
  })

  it('aceita vários status (link "aguardando conferência" da Visão Geral)', () => {
    expect(filtrar({ status: 'pendente,em_conferencia' })).toEqual(['100', '200'])
  })

  it('filtra por vencimento próximo e vencidos, como a Visão Geral', () => {
    expect(filtrar({ vencimento: 'proximo' })).toEqual(['100'])
    expect(filtrar({ vencimento: 'vencido' })).toEqual(['400'])
  })

  it('filtra pelo período de recebimento', () => {
    expect(filtrar({ periodo: '30d' })).not.toContain('300')
    expect(filtrar({ periodo: 'personalizado', ate: iso(subDays(hoje, 30)) })).toEqual(['300'])
  })

  it('ordena por vencimento e por número', () => {
    expect(ordenarDocumentos(DOCUMENTOS, 'vencimento').map((d) => d.numeroNf)[0]).toBe('400')
    expect(ordenarDocumentos(DOCUMENTOS, 'numero').map((d) => d.numeroNf)).toEqual(['100', '200', '300', '400'])
  })
})

describe('paginação, períodos e vencimento', () => {
  it('corrige páginas fora do intervalo', () => {
    const itens = Array.from({ length: 23 }, (_, i) => i)
    expect(paginar(itens, 99, 10)).toMatchObject({ pagina: 3, totalPaginas: 3, inicio: 20 })
    expect(paginar(itens, 99, 10).itens).toHaveLength(3)
    expect(paginar([], 1, 10)).toMatchObject({ pagina: 1, totalPaginas: 1 })
  })

  it('converte períodos em intervalos', () => {
    expect(intervaloDoPeriodo('tudo', '', '', hoje)).toBeNull()
    const seteDias = intervaloDoPeriodo('7d', '', '', hoje)
    expect(dentroDoIntervalo(subDays(hoje, 6).toISOString(), seteDias)).toBe(true)
    expect(dentroDoIntervalo(subDays(hoje, 8).toISOString(), seteDias)).toBe(false)
  })

  it('classifica o vencimento', () => {
    expect(situacaoVencimento(iso(subDays(hoje, 1)), hoje)).toBe('vencido')
    expect(situacaoVencimento(iso(hoje), hoje)).toBe('proximo')
    expect(situacaoVencimento(iso(addDays(hoje, 7)), hoje)).toBe('proximo')
    expect(situacaoVencimento(iso(addDays(hoje, 8)), hoje)).toBe('futuro')
    expect(situacaoVencimento(null)).toBeNull()
  })
})

describe('histórico', () => {
  it('agrupa por dia e resume as operações', () => {
    const eventos = [
      { ocorridoEm: hoje.toISOString(), operacao: 'classificacao', resultado: 'sucesso' },
      { ocorridoEm: hoje.toISOString(), operacao: 'validacao', resultado: 'falha' },
      { ocorridoEm: subDays(hoje, 1).toISOString(), operacao: 'envio_conferencia', resultado: 'pendente' },
    ]
    const grupos = agruparPorDia(eventos, hoje)
    expect(grupos.map((g) => [g.rotulo, g.eventos.length])).toEqual([
      ['Hoje', 2],
      ['Ontem', 1],
    ])
    expect(resumirEventos(eventos)).toEqual({ total: 3, classificacoes: 1, aguardando: 1, inconsistencias: 1 })
  })

  it('sugere a classificação a partir das notas anteriores do fornecedor', () => {
    const anteriores = [
      { fornecedor: 'ENEL', nomeFinal: 'x', recebidoEm: '2026-11-01', filial: 'SEDE', departamento: 'ADM', tipoReferencia: 'CTT', numeroReferencia: '12345', pagamento: 'DB', numeroNf: '1' },
      { fornecedor: 'ENEL', nomeFinal: 'x', recebidoEm: '2026-10-01', filial: 'SEDE', departamento: 'ADM', tipoReferencia: 'CTT', numeroReferencia: '12345', pagamento: 'DB', numeroNf: '2' },
    ]
    // A referência (OC/contrato) não é sugerida pelo histórico: vem só do contrato cadastrado no fornecedor.
    expect(sugerirPeloHistorico(anteriores, 'ENEL').sugestoes).toEqual({
      filial: 'SEDE',
      departamento: 'ADM',
      pagamento: 'DB',
    })
    expect(sugerirPeloHistorico(anteriores, 'FRAPORT')).toBeNull()
  })
})
