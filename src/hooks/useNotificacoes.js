import { useEffect, useState } from 'react'
import { MODO_API } from '../services/api/modo.js'
import { listarNotificacoes } from '../services/notificacoesService.js'
import * as remoto from '../services/remoto/index.js'
import { useServico } from './useServico.js'

const LIDAS_STORAGE_KEY = 'nexus-nf:notificacoes-lidas'
/** No modo servidor, outras pessoas também registram notas: a lista é atualizada periodicamente. */
const ATUALIZAR_A_CADA_MS = 60_000

function lerLidas() {
  try {
    return new Set(JSON.parse(localStorage.getItem(LIDAS_STORAGE_KEY) ?? '[]'))
  } catch {
    return new Set()
  }
}

/**
 * Modo offline: notificações calculadas a partir dos documentos do navegador;
 * o "lida" fica salvo neste navegador.
 */
function useNotificacoesLocal() {
  const { dados } = useServico(listarNotificacoes, { recarregarQuando: ['documentos'] })
  const [lidas, setLidas] = useState(lerLidas)

  const lista = dados ?? []
  const itens = lista.map((n) => ({ ...n, lida: lidas.has(n.id) }))

  function salvar(novas) {
    // Guarda só ids que ainda existem, para a lista não crescer indefinidamente.
    const atuais = new Set(lista.map((n) => n.id))
    const filtradas = new Set([...novas].filter((id) => atuais.has(id)))
    setLidas(filtradas)
    try {
      localStorage.setItem(LIDAS_STORAGE_KEY, JSON.stringify([...filtradas]))
    } catch {
      // Sem armazenamento: o estado de leitura vale só nesta sessão.
    }
  }

  return {
    itens,
    carregando: !dados,
    naoLidas: itens.filter((n) => !n.lida).length,
    marcarComoLida: (id) => salvar(new Set([...lidas, id])),
    marcarTodasComoLidas: () => salvar(new Set(lista.map((n) => n.id))),
  }
}

/** Modo servidor: GET /api/notificacoes; a leitura fica guardada no servidor, por usuário. */
function useNotificacoesServidor() {
  const { dados, recarregar } = useServico(remoto.listarNotificacoes, { recarregarQuando: ['documentos'] })
  const [respostaLocal, setRespostaLocal] = useState(null)

  useEffect(() => {
    const intervalo = setInterval(recarregar, ATUALIZAR_A_CADA_MS)
    return () => clearInterval(intervalo)
  }, [recarregar])

  // A resposta de "marcar como lida" já traz a lista atualizada; vale até a próxima busca.
  const atual = respostaLocal?.base === dados ? respostaLocal.lista : dados

  async function aplicar(promessa) {
    const lista = await promessa.catch(() => null)
    if (lista) setRespostaLocal({ base: dados, lista })
  }

  return {
    itens: atual?.itens ?? [],
    carregando: !dados,
    naoLidas: atual?.naoLidas ?? 0,
    marcarComoLida: (id) => aplicar(remoto.marcarNotificacoesLidas([id])),
    marcarTodasComoLidas: () => aplicar(remoto.marcarTodasNotificacoesLidas()),
  }
}

/** Notificações do usuário (mesma interface nos dois modos). */
export const useNotificacoes = MODO_API ? useNotificacoesServidor : useNotificacoesLocal
