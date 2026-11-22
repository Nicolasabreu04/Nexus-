import { createContext } from 'react'

/** Chave usada no localStorage (também lida pelo script anti-flash do index.html). */
export const THEME_STORAGE_KEY = 'nexus-nf:tema'

/** @typedef {'light' | 'dark' | 'system'} Theme */

export const ThemeContext = createContext(null)
