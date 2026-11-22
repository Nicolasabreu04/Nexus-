import { useCallback, useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'

/** Copia texto para a área de transferência e indica sucesso por 2 segundos. */
export function useCopiar() {
  const [copiado, setCopiado] = useState(false)
  const timer = useRef(null)

  useEffect(() => () => clearTimeout(timer.current), [])

  const copiar = useCallback(async (texto) => {
    try {
      await navigator.clipboard.writeText(texto)
      setCopiado(true)
      toast.success('Nomenclatura copiada.')
      clearTimeout(timer.current)
      timer.current = setTimeout(() => setCopiado(false), 2000)
    } catch {
      toast.error('Não foi possível copiar. Selecione o texto manualmente.')
    }
  }, [])

  return { copiado, copiar }
}
