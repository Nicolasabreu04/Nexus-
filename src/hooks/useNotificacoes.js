import { useState } from 'react'
import { listarNotificacoes } from '../services/notificacoesService.js'
import { useServico } from './useServico.js'

const LIDAS_STORAGE_KEY = 'nexus-nf:notificacoes-lidas'

function lerLidas() {
  try {
    return new Set(JSON.parse(localStorage.getItem(LIDAS_STORAGE_KEY) ?? '[]'))
  } catch {
    return new Set()
  }
}

/**
 * Notificações do usuário, calculadas a partir dos documentos e atualizadas
 * sozinhas quando os documentos mudam. O "lida" fica salvo neste navegador.
 */
export function useNotificacoes() {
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
