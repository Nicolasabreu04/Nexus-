import { useCallback, useState } from 'react'
import { NOTIFICACOES_DEMO } from '../mocks/notificacoes.js'

/**
 * Notificações do usuário. Hoje vêm dos dados demonstrativos;
 * na Etapa 8 passam a ser calculadas a partir dos documentos (serviço).
 */
export function useNotificacoes() {
  const [itens, setItens] = useState(NOTIFICACOES_DEMO)

  const marcarComoLida = useCallback((id) => {
    setItens((lista) => lista.map((n) => (n.id === id ? { ...n, lida: true } : n)))
  }, [])

  const marcarTodasComoLidas = useCallback(() => {
    setItens((lista) => lista.map((n) => ({ ...n, lida: true })))
  }, [])

  return {
    itens,
    naoLidas: itens.filter((n) => !n.lida).length,
    marcarComoLida,
    marcarTodasComoLidas,
  }
}
