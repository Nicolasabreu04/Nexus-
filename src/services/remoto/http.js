import { ErroDeNegocio } from '../api/erros.js'
import { URL_API } from '../api/modo.js'
import { encerrarSessaoLocal, lerSessao } from '../api/sessao.js'

/**
 * Cliente HTTP da API.
 * - envia o token de acesso em todas as chamadas;
 * - converte as respostas de erro {mensagem, campo} em ErroDeNegocio — o mesmo erro
 *   da camada simulada, então os formulários mostram a mensagem no campo certo;
 * - 401 (sessão expirada/encerrada): limpa a sessão e leva à tela de login.
 */

export class ErroDeServidor extends ErroDeNegocio {
  constructor(mensagem, { campo, status } = {}) {
    super(mensagem, { campo })
    this.status = status
  }
}

/**
 * @param {string} caminho  Ex.: '/filiais'
 * @param {{ metodo?: string, corpo?: object, formulario?: FormData, resposta?: 'json'|'blob'|'nada',
 *           autenticar?: boolean }} opcoes
 */
export async function api(caminho, { metodo = 'GET', corpo, formulario, resposta = 'json', autenticar = true } = {}) {
  const cabecalhos = {}
  const sessao = lerSessao()
  if (autenticar && sessao) cabecalhos.Authorization = `Bearer ${sessao.token}`
  if (corpo !== undefined) cabecalhos['Content-Type'] = 'application/json'

  let resp
  try {
    resp = await fetch(`${URL_API}${caminho}`, {
      method: metodo,
      headers: cabecalhos,
      body: formulario ?? (corpo !== undefined ? JSON.stringify(corpo) : undefined),
    })
  } catch {
    throw new ErroDeServidor('Não foi possível falar com o servidor. Verifique se a API está no ar e tente de novo.', {
      status: 0,
    })
  }

  if (!resp.ok) {
    const erro = await resp.json().catch(() => ({}))
    const mensagem = erro.mensagem ?? `Erro ${resp.status} no servidor.`
    if (resp.status === 401 && autenticar) encerrarSessaoLocal(mensagem)
    throw new ErroDeServidor(mensagem, { campo: erro.campo, status: resp.status })
  }

  if (resposta === 'nada' || resp.status === 204) return null
  if (resposta === 'blob') {
    const disposicao = resp.headers.get('Content-Disposition') ?? ''
    const nome = /filename\*?=(?:UTF-8'')?"?([^";]+)"?/i.exec(disposicao)?.[1]
    return { blob: await resp.blob(), nome: nome ? decodeURIComponent(nome) : 'arquivo' }
  }
  return resp.json()
}

/** Busca todas as páginas de uma listagem paginada ({ itens, totalPaginas }). */
export async function todasAsPaginas(caminho, porPagina = 200) {
  const separador = caminho.includes('?') ? '&' : '?'
  const itens = []
  for (let pagina = 1; ; pagina++) {
    const resposta = await api(`${caminho}${separador}porPagina=${porPagina}&pagina=${pagina}`)
    itens.push(...resposta.itens)
    if (pagina >= resposta.totalPaginas) return itens
  }
}
