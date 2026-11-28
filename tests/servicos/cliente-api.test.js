// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ErroDeNegocio } from '../../src/services/api/erros.js'
import { EVENTO_SESSAO_ENCERRADA, lerSessao, salvarSessao } from '../../src/services/api/sessao.js'
import { api, todasAsPaginas } from '../../src/services/remoto/http.js'

const respostaJson = (status, corpo) =>
  new Response(JSON.stringify(corpo), { status, headers: { 'Content-Type': 'application/json' } })

const SESSAO = { token: 'abc123', expiraEm: new Date(Date.now() + 3_600_000).toISOString(), usuario: { nome: 'Mariana' } }

beforeEach(() => {
  localStorage.clear()
  vi.stubGlobal('fetch', vi.fn())
})
afterEach(() => vi.unstubAllGlobals())

describe('cliente da API (modo servidor)', () => {
  it('envia o token de acesso e o corpo em JSON', async () => {
    salvarSessao(SESSAO)
    fetch.mockResolvedValue(respostaJson(200, { ok: true }))
    await api('/filiais', { metodo: 'POST', corpo: { sigla: 'FOR' } })
    const [, opcoes] = fetch.mock.calls[0]
    expect(opcoes.headers.Authorization).toBe('Bearer abc123')
    expect(opcoes.body).toBe('{"sigla":"FOR"}')
  })

  it('converte o erro da API em ErroDeNegocio com o campo, para o formulário', async () => {
    fetch.mockResolvedValue(respostaJson(409, { mensagem: 'Já existe uma filial com a sigla SSA.', campo: 'sigla' }))
    const erro = await api('/filiais', { metodo: 'POST', corpo: {} }).catch((e) => e)
    expect(erro).toBeInstanceOf(ErroDeNegocio)
    expect([erro.message, erro.campo, erro.status]).toEqual(['Já existe uma filial com a sigla SSA.', 'sigla', 409])
  })

  it('sessão recusada (401): apaga a sessão e avisa a interface', async () => {
    salvarSessao(SESSAO)
    const aviso = vi.fn()
    window.addEventListener(EVENTO_SESSAO_ENCERRADA, aviso)
    fetch.mockResolvedValue(respostaJson(401, { mensagem: 'Sua sessão expirou. Faça login novamente.' }))
    await expect(api('/documentos')).rejects.toThrow('Sua sessão expirou')
    expect(lerSessao()).toBeNull()
    expect(aviso.mock.calls[0][0].detail.motivo).toBe('Sua sessão expirou. Faça login novamente.')
    window.removeEventListener(EVENTO_SESSAO_ENCERRADA, aviso)
  })

  it('senha errada no login (401) não derruba sessão nenhuma', async () => {
    const aviso = vi.fn()
    window.addEventListener(EVENTO_SESSAO_ENCERRADA, aviso)
    fetch.mockResolvedValue(respostaJson(401, { mensagem: 'E-mail ou senha incorretos.' }))
    await expect(api('/auth/login', { metodo: 'POST', corpo: {}, autenticar: false })).rejects.toThrow('incorretos')
    expect(aviso).not.toHaveBeenCalled()
    window.removeEventListener(EVENTO_SESSAO_ENCERRADA, aviso)
  })

  it('avisa quando o servidor está fora do ar', async () => {
    fetch.mockRejectedValue(new TypeError('Failed to fetch'))
    await expect(api('/saude')).rejects.toThrow('Não foi possível falar com o servidor')
  })

  it('busca todas as páginas de uma listagem', async () => {
    fetch
      .mockResolvedValueOnce(respostaJson(200, { itens: [1, 2], totalPaginas: 2 }))
      .mockResolvedValueOnce(respostaJson(200, { itens: [3], totalPaginas: 2 }))
    expect(await todasAsPaginas('/documentos', 2)).toEqual([1, 2, 3])
    expect(fetch.mock.calls[1][0]).toBe('/documentos?porPagina=2&pagina=2')
  })

  it('baixa arquivos com o nome enviado pelo servidor', async () => {
    fetch.mockResolvedValue(
      new Response('PK', { status: 200, headers: { 'Content-Disposition': 'attachment; filename="NEXUS-NF_lote.zip"' } }),
    )
    const { nome, blob } = await api('/lotes/x/zip', { resposta: 'blob' })
    expect(nome).toBe('NEXUS-NF_lote.zip')
    expect(await blob.text()).toBe('PK')
  })

  it('sessão vencida guardada no navegador é ignorada', () => {
    salvarSessao({ ...SESSAO, expiraEm: new Date(Date.now() - 1000).toISOString() })
    expect(lerSessao()).toBeNull()
  })
})
