import { useContext } from 'react'
import { ThemeContext } from '../context/theme-context.js'

/** @returns {{ theme: 'light'|'dark'|'system', resolvedTheme: 'light'|'dark', setTheme: (t: string) => void }} */
export function useTheme() {
  const context = useContext(ThemeContext)
  if (!context) {
    throw new Error('useTheme deve ser usado dentro de <ThemeProvider>.')
  }
  return context
}
