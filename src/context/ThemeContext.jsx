import { useCallback, useEffect, useMemo, useState } from 'react'
import { THEME_STORAGE_KEY, ThemeContext } from './theme-context.js'

const TEMAS_VALIDOS = ['light', 'dark', 'system']
const darkQuery = () => window.matchMedia('(prefers-color-scheme: dark)')

function lerPreferencia() {
  try {
    const salvo = localStorage.getItem(THEME_STORAGE_KEY)
    return TEMAS_VALIDOS.includes(salvo) ? salvo : 'system'
  } catch {
    return 'system'
  }
}

/**
 * Controla o tema da aplicação (claro, escuro ou do sistema),
 * aplica data-theme no <html> e persiste a preferência.
 */
export function ThemeProvider({ children }) {
  const [theme, setThemeState] = useState(lerPreferencia)
  const [systemDark, setSystemDark] = useState(() => darkQuery().matches)

  useEffect(() => {
    const mq = darkQuery()
    const onChange = (event) => setSystemDark(event.matches)
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])

  const resolvedTheme = theme === 'system' ? (systemDark ? 'dark' : 'light') : theme

  useEffect(() => {
    document.documentElement.dataset.theme = resolvedTheme
  }, [resolvedTheme])

  const setTheme = useCallback((next) => {
    setThemeState(next)
    try {
      localStorage.setItem(THEME_STORAGE_KEY, next)
    } catch {
      // Armazenamento indisponível (ex.: navegação privada): o tema vale só nesta sessão.
    }
  }, [])

  const value = useMemo(
    () => ({ theme, resolvedTheme, setTheme }),
    [theme, resolvedTheme, setTheme],
  )

  return <ThemeContext value={value}>{children}</ThemeContext>
}
