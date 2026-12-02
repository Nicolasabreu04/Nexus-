import { useCallback, useEffect, useMemo, useState } from 'react'
import { USUARIO_DEMO } from '../mocks/usuario.js'
import { MODO_API } from '../services/api/modo.js'
import { EVENTO_SESSAO_ENCERRADA, apagarSessao, lerSessao, salvarSessao } from '../services/api/sessao.js'
import * as remoto from '../services/remoto/index.js'
import { AuthContext } from './auth-context.js'

/** No modo offline não há login: o usuário de demonstração pode tudo. */
const USUARIO_OFFLINE = { ...USUARIO_DEMO, perfil: 'administrador', deveTrocarSenha: false }

/**
 * Usuário autenticado.
 *
 * - modo servidor: login de verdade (POST /api/auth/login). A sessão fica guardada
 *   até expirar ou até o usuário sair; se o servidor recusar o token (sessão vencida,
 *   usuário desativado), a interface volta para a tela de login com o motivo.
 * - modo offline: usuário de demonstração, sem login.
 */
export function AuthProvider({ children }) {
  const [sessao, setSessao] = useState(() => (MODO_API ? lerSessao() : null))
  const [motivoSaida, setMotivoSaida] = useState(null)

  // Sessão recusada pelo servidor em qualquer chamada.
  useEffect(() => {
    if (!MODO_API) return
    const aoEncerrar = (evento) => {
      setSessao(null)
      setMotivoSaida(evento.detail?.motivo ?? 'Sua sessão terminou. Entre novamente.')
    }
    window.addEventListener(EVENTO_SESSAO_ENCERRADA, aoEncerrar)
    return () => window.removeEventListener(EVENTO_SESSAO_ENCERRADA, aoEncerrar)
  }, [])

  // Ao abrir o sistema com uma sessão guardada, confere se ela ainda vale e atualiza os dados do usuário.
  const token = sessao?.token
  useEffect(() => {
    if (!MODO_API || !token) return
    remoto
      .obterUsuarioLogado()
      .then((usuario) => {
        setSessao((atual) => {
          if (!atual) return atual
          const nova = { ...atual, usuario }
          salvarSessao(nova)
          return nova
        })
      })
      .catch(() => {}) // 401 já é tratado pelo evento acima
  }, [token])

  const iniciarSessao = useCallback((resposta) => {
    const nova = { token: resposta.token, expiraEm: resposta.expiraEm, usuario: resposta.usuario }
    salvarSessao(nova)
    setMotivoSaida(null)
    setSessao(nova)
    return resposta.usuario
  }, [])

  const entrar = useCallback(
    async (email, senha) => iniciarSessao(await remoto.entrar(email, senha)),
    [iniciarSessao],
  )

  /** Primeiro acesso: cria a conta do administrador (banco sem usuários) e já entra. */
  const criarPrimeiraConta = useCallback(
    async (dados) => iniciarSessao(await remoto.criarPrimeiraConta(dados)),
    [iniciarSessao],
  )

  const sair = useCallback(async () => {
    if (!MODO_API) return
    await remoto.sair().catch(() => {}) // mesmo sem resposta do servidor, sai deste navegador
    apagarSessao()
    setSessao(null)
  }, [])

  const trocarSenha = useCallback(async (senhaAtual, novaSenha) => {
    await remoto.trocarSenha(senhaAtual, novaSenha)
    const usuario = await remoto.obterUsuarioLogado()
    setSessao((atual) => {
      const nova = { ...atual, usuario }
      salvarSessao(nova)
      return nova
    })
  }, [])

  const value = useMemo(() => {
    const usuario = MODO_API ? sessao?.usuario : USUARIO_OFFLINE
    return {
      modoServidor: MODO_API,
      autenticado: Boolean(usuario),
      usuario: usuario ?? null,
      /** Pode alterar cadastros, contrato, layout da renomeação e usuários. */
      administrador: usuario?.perfil === 'administrador',
      motivoSaida,
      entrar,
      criarPrimeiraConta,
      sair,
      trocarSenha,
    }
  }, [sessao, motivoSaida, entrar, criarPrimeiraConta, sair, trocarSenha])

  return <AuthContext value={value}>{children}</AuthContext>
}
