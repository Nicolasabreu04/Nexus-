/**
 * Implementações dos serviços no MODO SERVIDOR (API FastAPI).
 *
 * Cada função tem o mesmo nome e devolve o mesmo formato da função equivalente da
 * camada simulada (src/services/*Service.js), que a chama quando MODO_API está ligado.
 * Depois de gravar algo, avisa as telas abertas (avisarAlteracao) para recarregarem.
 */
import { DEPARTAMENTOS } from '../../models/departamentos.js'
import { avisarAlteracao } from '../api/mockDb.js'
import { api, todasAsPaginas } from './http.js'

const comCorDoDepartamento = (itens) =>
  itens.map((item) => ({ ...DEPARTAMENTOS.find((d) => d.sigla === item.sigla), ...item }))

async function gravar(colecoes, promessa) {
  const resultado = await promessa
  avisarAlteracao(colecoes)
  return resultado
}

// ---------- Documentos ----------

export const listarDocumentos = () => todasAsPaginas('/documentos')

export const contarDocumentosEmAberto = async () => (await api('/documentos/pendencias')).total

/** `conteudo`: o arquivo (File) selecionado pelo usuário. */
export function registrarDocumento({ dados, conteudo }) {
  const formulario = new FormData()
  formulario.append('arquivo', conteudo)
  formulario.append('dados', JSON.stringify(dados))
  return gravar(['documentos', 'historico'], api('/documentos', { metodo: 'POST', formulario }))
}

export const enviarParaConferencia = (id) =>
  gravar(['documentos', 'historico'], api(`/documentos/${id}/enviar-conferencia`, { metodo: 'POST' }))

export const registrarInconsistencia = (id, observacao) =>
  gravar(['documentos', 'historico'], api(`/documentos/${id}/inconsistencia`, { metodo: 'POST', corpo: { observacao } }))

export const concluirClassificacao = (id, dados) =>
  gravar(['documentos', 'historico'], api(`/documentos/${id}/classificar`, { metodo: 'POST', corpo: dados }))

/** Leitura do arquivo pelo servidor (inclui OCR de PDFs digitalizados). Não grava nada. */
export function lerDocumento(arquivo) {
  const formulario = new FormData()
  formulario.append('arquivo', arquivo)
  return api('/documentos/leitura', { metodo: 'POST', formulario })
}

/** Arquivo já renomeado, como está guardado no servidor. */
export const baixarArquivoDocumento = (id) => api(`/documentos/${id}/arquivo`, { resposta: 'blob' })

// ---------- Lotes ----------

/** @param {{ dados: object, conteudo: File }[]} itens */
export function registrarLote(itens) {
  const formulario = new FormData()
  for (const { conteudo } of itens) formulario.append('arquivos', conteudo)
  formulario.append('dados', JSON.stringify(itens.map((i) => i.dados)))
  return gravar(['documentos', 'historico'], api('/lotes', { metodo: 'POST', formulario }))
}

export const baixarZipLote = (id) => api(`/lotes/${id}/zip`, { resposta: 'blob' })

// ---------- Histórico ----------

export const listarEventos = () => todasAsPaginas('/historico?periodo=tudo', 500)
export const listarEventosDoDocumento = (id) => api(`/documentos/${id}/historico`)

// ---------- Filiais ----------

export const listarFiliais = () => api('/filiais')

export async function obterUsoFilial(sigla) {
  const filial = (await listarFiliais()).find((f) => f.sigla === sigla)
  const uso = await api(`/filiais/${filial.id}/uso`)
  return { ...uso, porDepartamento: comCorDoDepartamento(uso.porDepartamento) }
}

export const criarFilial = (dados) => gravar(['filiais'], api('/filiais', { metodo: 'POST', corpo: dados }))
export const atualizarFilial = (id, dados) => gravar(['filiais'], api(`/filiais/${id}`, { metodo: 'PUT', corpo: dados }))
export const alterarStatusFilial = (id, ativa) =>
  gravar(['filiais'], api(`/filiais/${id}/status`, { metodo: 'PATCH', corpo: { ativa } }))

// ---------- Fornecedores ----------

export const listarFornecedores = () => api('/fornecedores')
export const listarFornecedoresSemCadastro = () => api('/fornecedores/sem-cadastro')

export async function obterUsoFornecedor(nomePadronizado) {
  const fornecedor = (await listarFornecedores()).find((f) => f.nomePadronizado === nomePadronizado)
  const uso = await api(`/fornecedores/${fornecedor.id}/uso`)
  return { ...uso, porDepartamento: comCorDoDepartamento(uso.porDepartamento) }
}

export const criarFornecedor = (dados) =>
  gravar(['fornecedores'], api('/fornecedores', { metodo: 'POST', corpo: dados }))
export const atualizarFornecedor = (id, dados) =>
  gravar(['fornecedores'], api(`/fornecedores/${id}`, { metodo: 'PUT', corpo: dados }))
export const alterarStatusFornecedor = (id, ativo) =>
  gravar(['fornecedores'], api(`/fornecedores/${id}/status`, { metodo: 'PATCH', corpo: { ativo } }))

// ---------- Layout da renomeação ----------

export const obterModeloNomenclatura = () => api('/configuracoes/nomenclatura')
export const salvarModeloNomenclatura = (dados) =>
  gravar(['nomenclatura'], api('/configuracoes/nomenclatura', { metodo: 'PUT', corpo: dados }))

// ---------- Visão Geral e notificações ----------

export async function obterResumoDashboard() {
  const resumo = await api('/dashboard/resumo')
  const { distribuicaoDepartamentos: distribuicao } = resumo
  return {
    ...resumo,
    distribuicaoDepartamentos: { ...distribuicao, itens: comCorDoDepartamento(distribuicao.itens) },
  }
}

export const listarNotificacoes = () => api('/notificacoes')
export const marcarNotificacoesLidas = (ids) => api('/notificacoes/lidas', { metodo: 'POST', corpo: { ids } })
export const marcarTodasNotificacoesLidas = () => api('/notificacoes/lidas/todas', { metodo: 'POST' })

// ---------- Dados da aplicação (Configurações) ----------

export async function obterEstatisticasDados() {
  const [documentos, historico, filiais, fornecedores] = await Promise.all([
    api('/documentos?porPagina=1'),
    api('/historico?periodo=tudo&porPagina=1'),
    listarFiliais(),
    listarFornecedores(),
  ])
  return {
    documentos: documentos.total,
    eventos: historico.total,
    filiais: filiais.length,
    fornecedores: fornecedores.length,
    bytes: null, // os dados ficam no servidor, não no navegador
  }
}

export async function exportarDados() {
  const [nomenclatura, filiais, fornecedores, documentos, historico] = await Promise.all([
    obterModeloNomenclatura(),
    listarFiliais(),
    listarFornecedores(),
    listarDocumentos(),
    listarEventos(),
  ])
  return { sistema: 'NEXUS NF', exportadoEm: new Date().toISOString(), nomenclatura, filiais, fornecedores, documentos, historico }
}

/** Situação da API e do banco (não exige login). */
export const obterSaude = () => api('/saude', { autenticar: false })

// ---------- Login e usuários ----------

export const entrar = (email, senha) =>
  api('/auth/login', { metodo: 'POST', corpo: { email, senha }, autenticar: false })
export const sair = () => api('/auth/logout', { metodo: 'POST', resposta: 'nada' })
export const obterUsuarioLogado = () => api('/auth/eu')
export const trocarSenha = (senhaAtual, novaSenha) =>
  api('/auth/senha', { metodo: 'PUT', corpo: { senhaAtual, novaSenha }, resposta: 'nada' })

/** O sistema ainda não tem nenhum usuário? (tela de primeiro acesso) */
export const obterSituacaoSistema = () => api('/auth/situacao', { autenticar: false })
export const criarPrimeiraConta = (dados) =>
  api('/auth/primeiro-acesso', { metodo: 'POST', corpo: dados, autenticar: false })

export const pedirRedefinicaoSenha = (email) =>
  api('/auth/esqueci-senha', { metodo: 'POST', corpo: { email }, autenticar: false })
export const verificarLinkRedefinicao = (token) =>
  api(`/auth/redefinir-senha?token=${encodeURIComponent(token)}`, { autenticar: false })
export const redefinirSenha = (token, novaSenha) =>
  api('/auth/redefinir-senha', { metodo: 'POST', corpo: { token, novaSenha }, autenticar: false, resposta: 'nada' })

export const listarUsuarios = () => api('/usuarios')
export const criarUsuario = (dados) => gravar(['usuarios'], api('/usuarios', { metodo: 'POST', corpo: dados }))
export const atualizarUsuario = (id, dados) =>
  gravar(['usuarios'], api(`/usuarios/${id}`, { metodo: 'PUT', corpo: dados }))
export const alterarStatusUsuario = (id, ativo) =>
  gravar(['usuarios'], api(`/usuarios/${id}/status`, { metodo: 'PATCH', corpo: { ativo } }))
