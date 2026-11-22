import { createContext } from 'react'

export const PREFERENCIAS_STORAGE_KEY = 'nexus-nf:preferencias'

/** { preferencias, atualizarPreferencias, restaurarPreferencias } — ver PreferenciasContext.jsx */
export const PreferenciasContext = createContext(null)
