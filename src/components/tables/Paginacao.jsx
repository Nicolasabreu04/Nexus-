import { ChevronLeft, ChevronRight } from 'lucide-react'
import { TAMANHOS_PAGINA } from '../../utils/paginacao.js'
import { cn } from '../../utils/cn.js'
import { formatarNumero } from '../../utils/formatters.js'
import { Button } from '../ui/Button.jsx'

/** Números exibidos: sempre a primeira, a última e as vizinhas da atual. 1 … 4 5 6 … 22 */
function paginasVisiveis(atual, total) {
  const numeros = new Set([1, total, atual - 1, atual, atual + 1].filter((n) => n >= 1 && n <= total))
  const ordenados = [...numeros].sort((a, b) => a - b)
  return ordenados.flatMap((n, i) => (i > 0 && n - ordenados[i - 1] > 1 ? ['…', n] : [n]))
}

/**
 * Rodapé de paginação de tabelas.
 * @param {string} rotuloItens  Ex.: 'documentos' → "Mostrando 1–10 de 214 documentos"
 */
export function Paginacao({ pagina, totalPaginas, total, inicio, quantidade, porPagina, onPagina, onPorPagina, rotuloItens = 'itens' }) {
  if (total === 0) return null

  return (
    <nav
      aria-label="Paginação"
      className="flex flex-col gap-3 border-t border-line px-5 py-3 text-[13px] text-fg-muted sm:flex-row sm:items-center sm:justify-between"
    >
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <p aria-live="polite">
          Mostrando{' '}
          <span className="font-medium tabular-nums text-fg">
            {formatarNumero(inicio + 1)}–{formatarNumero(inicio + quantidade)}
          </span>{' '}
          de <span className="font-medium tabular-nums text-fg">{formatarNumero(total)}</span> {rotuloItens}
        </p>
        {onPorPagina && (
          <label className="flex items-center gap-2">
            Por página
            <select
              value={porPagina}
              onChange={(event) => onPorPagina(Number(event.target.value))}
              className="h-7 cursor-pointer rounded-md border border-line bg-surface px-1.5 text-[13px] text-fg focus:border-primary focus:outline-none focus:ring-3 focus:ring-primary/15"
            >
              {TAMANHOS_PAGINA.map((tamanho) => (
                <option key={tamanho} value={tamanho}>
                  {tamanho}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>

      {totalPaginas > 1 && (
        <div className="flex items-center gap-1">
          <Button variant="ghost" size="icon" disabled={pagina === 1} onClick={() => onPagina(pagina - 1)} aria-label="Página anterior">
            <ChevronLeft />
          </Button>
          {paginasVisiveis(pagina, totalPaginas).map((item, indice) =>
            item === '…' ? (
              <span key={`reticencias-${indice}`} className="w-6 text-center text-fg-subtle" aria-hidden="true">
                …
              </span>
            ) : (
              <button
                key={item}
                type="button"
                onClick={() => onPagina(item)}
                aria-current={item === pagina ? 'page' : undefined}
                aria-label={`Página ${item}`}
                className={cn(
                  'h-8 min-w-8 rounded-md px-2 text-[13px] font-medium tabular-nums transition-colors',
                  'focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-primary/25',
                  item === pagina ? 'bg-primary text-primary-fg' : 'text-fg-muted hover:bg-surface-muted hover:text-fg',
                )}
              >
                {item}
              </button>
            ),
          )}
          <Button
            variant="ghost"
            size="icon"
            disabled={pagina === totalPaginas}
            onClick={() => onPagina(pagina + 1)}
            aria-label="Próxima página"
          >
            <ChevronRight />
          </Button>
        </div>
      )}
    </nav>
  )
}
