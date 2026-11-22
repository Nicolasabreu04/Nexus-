import { useCallback, useMemo, useState } from 'react'
import { FORMATOS_DATA, PREFERENCIAS_PADRAO } from '../models/preferencias.js'
import { definirFormatoData } from '../utils/formatters.js'
import { PREFERENCIAS_STORAGE_KEY, PreferenciasContext } from './preferencias-context.js'

function lerPreferencias() {
  try {
    const salvas = JSON.parse(localStorage.getItem(PREFERENCIAS_STORAGE_KEY) ?? '{}')
    const formatoValido = FORMATOS_DATA.some((f) => f.valor === salvas.formatoData)
    return {
      nomeSistema: typeof salvas.nomeSistema === 'string' && salvas.nomeSistema.trim() ? salvas.nomeSistema : PREFERENCIAS_PADRAO.nomeSistema,
      formatoData: formatoValido ? salvas.formatoData : PREFERENCIAS_PADRAO.formatoData,
    }
  } catch {
    return { ...PREFERENCIAS_PADRAO }
  }
}

function salvarPreferencias(preferencias) {
  try {
    localStorage.setItem(PREFERENCIAS_STORAGE_KEY, JSON.stringify(preferencias))
  } catch {
    // Armazenamento indisponível: a preferência vale só nesta sessão.
  }
}

/** Mantém as preferências de interface e aplica o formato de data aos formatadores. */
export function PreferenciasProvider({ children }) {
  const [preferencias, setPreferencias] = useState(() => {
    const iniciais = lerPreferencias()
    definirFormatoData(iniciais.formatoData)
    return iniciais
  })

  const aplicar = useCallback((novas) => {
    salvarPreferencias(novas)
    definirFormatoData(novas.formatoData)
    setPreferencias(novas)
  }, [])

  const atualizarPreferencias = useCallback(
    (alteracoes) => aplicar({ ...preferencias, ...alteracoes }),
    [aplicar, preferencias],
  )
  const restaurarPreferencias = useCallback(() => aplicar({ ...PREFERENCIAS_PADRAO }), [aplicar])

  const valor = useMemo(
    () => ({ preferencias, atualizarPreferencias, restaurarPreferencias }),
    [preferencias, atualizarPreferencias, restaurarPreferencias],
  )

  return <PreferenciasContext value={valor}>{children}</PreferenciasContext>
}
