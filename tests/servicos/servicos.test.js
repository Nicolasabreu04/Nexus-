// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest'

// Sem o atraso artificial que imita a rede: os testes rodam instantaneamente.
vi.mock('../../src/services/api/mockDb.js', async (original) => ({
  ...(await original()),
  simularLatencia: () => Promise.resolve(),
}))

const documentos = await import('../../src/services/documentosService.js')
const historico = await import('../../src/services/historicoService.js')
const filiais = await import('../../src/services/filiaisService.js')
const fornecedores = await import('../../src/services/fornecedoresService.js')
const nomenclatura = await import('../../src/services/nomenclaturaService.js')
const sistema = await import('../../src/services/sistemaService.js')
const notificacoes = await import('../../src/services/notificacoesService.js')

const NOVA_NOTA = {
  numeroNf: '4521',
  filial: 'REC',
  fornecedor: 'PAPELARIA',
  departamento: 'ADM',
  tipoReferencia: 'OC',
  numeroReferencia: '4500123456',
  pagamento: 'BB',
  dataEmissao: '2026-11-20',
  vencimento: '2026-12-15',
  chaveAcesso: '26261111222333000181550010000045211123456783',
  origemDados: 'xml',
  leituraAutomatica: { camposLidos: 9, camposSugeridos: 1 },
}
const ARQUIVO = { nome: 'nota.xml', extensao: 'xml', tamanho: 2048 }
const USUARIO = 'Mariana Costa'

const operacoes = async (id) => (await historico.listarEventosDoDocumento(id)).map((e) => `${e.operacao}/${e.resultado}`)

beforeEach(() => localStorage.clear())

describe('registro de documentos', () => {
  it('registra a nota com o nome padronizado e grava o histórico', async () => {
    const doc = await documentos.registrarDocumento({ dados: NOVA_NOTA, arquivo: ARQUIVO, responsavel: USUARIO })
    expect(doc).toMatchObject({
      status: 'processado',
      nomeFinal: 'REC-NF4521-PAPELARIA-ADM-OC4500123456-BB-15.12.2026.xml',
      pastaDestino: '/DOCUMENTOS/ADM/REC/',
      versaoNomenclatura: 1,
    })
    expect(await operacoes(doc.id)).toEqual(['recebimento/sucesso', 'leitura_automatica/sucesso', 'classificacao/sucesso'])
  })

  it('recusa nota duplicada (mesma chave ou mesma NF do mesmo fornecedor)', async () => {
    await documentos.registrarDocumento({ dados: NOVA_NOTA, arquivo: ARQUIVO, responsavel: USUARIO })
    await expect(documentos.registrarDocumento({ dados: NOVA_NOTA, arquivo: ARQUIVO, responsavel: USUARIO })).rejects.toThrow(/chave de acesso/)
    await expect(
      documentos.registrarDocumento({ dados: { ...NOVA_NOTA, chaveAcesso: null }, arquivo: ARQUIVO, responsavel: USUARIO }),
    ).rejects.toThrow(/já está registrada/)
  })

  it('usa o layout de renomeação vigente e registra a versão', async () => {
    await nomenclatura.salvarModeloNomenclatura(
      { segmentos: ['fornecedor', 'numeroNf', 'vencimento'], separador: '_', prefixoNf: 'NF', formatoVencimento: 'AAAA-MM-DD' },
      USUARIO,
    )
    const doc = await documentos.registrarDocumento({ dados: NOVA_NOTA, arquivo: ARQUIVO, responsavel: USUARIO })
    expect(doc.nomeFinal).toBe('PAPELARIA_NF4521_2026-12-15.xml')
    expect(doc.versaoNomenclatura).toBe(2)
  })
})

describe('ciclo de vida do documento', () => {
  it('pendente → conferência → inconsistência → classificado, com histórico', async () => {
    const pendente = (await documentos.listarDocumentos()).find((d) => d.status === 'pendente')

    await documentos.enviarParaConferencia(pendente.id, USUARIO)
    await expect(documentos.enviarParaConferencia(pendente.id, USUARIO)).rejects.toThrow(/Em conferência/)

    await documentos.registrarInconsistencia(pendente.id, 'Valor divergente do pedido', USUARIO)
    const corrigido = await documentos.concluirClassificacao(
      pendente.id,
      { filial: 'SSA', departamento: 'OPE', tipoReferencia: 'OC', numeroReferencia: '111222', pagamento: 'BB', vencimento: pendente.vencimento },
      USUARIO,
    )

    expect(corrigido).toMatchObject({ status: 'processado', observacao: null, responsavel: USUARIO })
    expect(corrigido.nomeFinal).toMatch(/^SSA-NF\d+-.+-OPE-OC111222-BB-/)
    expect(await operacoes(pendente.id)).toEqual([
      'recebimento/sucesso',
      'envio_conferencia/pendente',
      'validacao/falha',
      'classificacao/sucesso',
    ])
  })

  it('bloqueia transições inválidas', async () => {
    const processado = (await documentos.listarDocumentos()).find((d) => d.status === 'processado')
    await expect(documentos.registrarInconsistencia(processado.id, 'Teste', USUARIO)).rejects.toThrow(/Processado/)
  })

  it('conta os documentos que exigem ação e gera notificações coerentes', async () => {
    const lista = await documentos.listarDocumentos()
    const emAberto = lista.filter((d) => ['pendente', 'em_conferencia', 'inconsistente'].includes(d.status)).length
    expect(await documentos.contarDocumentosEmAberto()).toBe(emAberto)

    const avisos = await notificacoes.listarNotificacoes()
    expect(avisos.filter((n) => n.tipo === 'incompleta')).toHaveLength(lista.filter((d) => d.status === 'inconsistente').length)
    expect(avisos.every((n) => n.link.startsWith('/documentos'))).toBe(true)
  })
})

describe('cadastros', () => {
  it('impede sigla e CNPJ repetidos e trava a sigla de filial com documentos', async () => {
    await filiais.criarFilial({ nome: 'Fortaleza', sigla: 'for', cnpj: '11.222.333/0001-81', cidade: 'Fortaleza', uf: 'CE' })
    await expect(filiais.criarFilial({ nome: 'X', sigla: 'SSA', cnpj: '', cidade: 'X', uf: 'BA' })).rejects.toMatchObject({ campo: 'sigla' })
    await expect(
      filiais.criarFilial({ nome: 'Y', sigla: 'YYY', cnpj: '11222333000181', cidade: 'Y', uf: 'BA' }),
    ).rejects.toMatchObject({ campo: 'cnpj' })

    const ssa = (await filiais.listarFiliais()).find((f) => f.sigla === 'SSA')
    expect(ssa.totalDocumentos).toBeGreaterThan(0)
    await expect(filiais.atualizarFilial(ssa.id, { ...ssa, sigla: 'SAL', cnpj: '' })).rejects.toThrow(/não pode ser alterada/)
  })

  it('aponta fornecedores que aparecem em documentos sem cadastro', async () => {
    expect(await fornecedores.listarFornecedoresSemCadastro()).toEqual([])
    await documentos.registrarDocumento({ dados: { ...NOVA_NOTA, fornecedor: 'NOVOFORN', chaveAcesso: null }, arquivo: ARQUIVO, responsavel: USUARIO })
    expect(await fornecedores.listarFornecedoresSemCadastro()).toEqual([{ nomePadronizado: 'NOVOFORN', totalDocumentos: 1 }])
  })
})

describe('dados da aplicação', () => {
  it('restaura os dados demonstrativos, mantendo as preferências', async () => {
    localStorage.setItem('nexus-nf:tema', 'dark')
    await filiais.criarFilial({ nome: 'Teste', sigla: 'TST', cnpj: '', cidade: 'X', uf: 'BA' })
    expect((await sistema.obterEstatisticasDados()).filiais).toBe(6)

    await sistema.restaurarDadosDemonstrativos()
    expect((await sistema.obterEstatisticasDados()).filiais).toBe(5)
    expect(localStorage.getItem('nexus-nf:tema')).toBe('dark')
  })
})
