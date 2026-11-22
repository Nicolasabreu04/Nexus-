import { useEffect, useRef } from 'react'
import { Search } from 'lucide-react'
import { useSearchParams } from 'react-router'
import { cn } from '../../utils/cn.js'
import { controlClasses } from '../ui/control-styles.js'

/**
 * Pesquisa da página atual. O termo fica na URL (?q=…), então a página lê com
 * useSearchParams, o link pode ser compartilhado e o "voltar" do navegador funciona.
 * Atalho: Ctrl+K (⌘K no Mac).
 */
export function HeaderSearch({ placeholder, className }) {
  const [params, setParams] = useSearchParams()
  const inputRef = useRef(null)
  const termo = params.get('q') ?? ''

  useEffect(() => {
    function onKeyDown(event) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        inputRef.current?.focus()
        inputRef.current?.select()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  function handleChange(event) {
    const valor = event.target.value
    setParams(
      (anteriores) => {
        const proximos = new URLSearchParams(anteriores)
        if (valor) proximos.set('q', valor)
        else proximos.delete('q')
        return proximos
      },
      { replace: true },
    )
  }

  return (
    <div role="search" className={cn('relative', className)}>
      <Search
        className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-fg-subtle"
        aria-hidden="true"
      />
      <input
        ref={inputRef}
        type="search"
        value={termo}
        onChange={handleChange}
        placeholder={placeholder}
        aria-label={placeholder}
        className={cn(controlClasses, 'h-8 bg-surface-muted pl-8 pr-3 text-[13px] md:pr-14 shadow-none focus:bg-surface')}
      />
      <kbd className="pointer-events-none absolute max-md:hidden right-2 top-1/2 -translate-y-1/2 rounded border border-line bg-surface px-1.5 font-sans text-[10px] font-medium text-fg-subtle">
        Ctrl K
      </kbd>
    </div>
  )
}
