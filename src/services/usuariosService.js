import { ErroDeNegocio } from './api/erros.js'
import { MODO_API } from './api/modo.js'
import * as remoto from './remoto/index.js'

/**
 * Usuários do sistema (somente administrador, somente no modo servidor).
 * No modo offline não há login nem usuários: a tela nem aparece no menu.
 */

function exigirServidor() {
  if (!MODO_API) throw new ErroDeNegocio('Usuários só existem no modo servidor.')
}

export async function listarUsuarios() {
  exigirServidor()
  return remoto.listarUsuarios()
}

export async function criarUsuario(dados) {
  exigirServidor()
  return remoto.criarUsuario(dados)
}

export async function atualizarUsuario(id, dados) {
  exigirServidor()
  return remoto.atualizarUsuario(id, dados)
}

export async function alterarStatusUsuario(id, ativo) {
  exigirServidor()
  return remoto.alterarStatusUsuario(id, ativo)
}
