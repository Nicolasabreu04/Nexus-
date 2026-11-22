import { ChevronRight } from 'lucide-react'
import { Link, useMatches } from 'react-router'
import { cn } from '../../utils/cn.js'

/**
 * Trilha de navegação gerada a partir das rotas.
 * Formato: Seção › Página (› Subpágina, quando existir). O último item é o título atual.
 */
export function Breadcrumb({ className }) {
  const paginas = useMatches().filter((match) => match.handle?.titulo)
  const secao = paginas.at(-1)?.handle.secao

  return (
    <nav aria-label="Trilha de navegação" className={cn('min-w-0', className)}>
      <ol className="flex items-center gap-1.5 text-[13px]">
        {secao && (
          <li className="hidden items-center gap-1.5 text-fg-muted sm:flex">
            {secao}
            <ChevronRight className="size-3.5 text-fg-subtle" aria-hidden="true" />
          </li>
        )}
        {paginas.map((match, index) => {
          const ultimo = index === paginas.length - 1
          return ultimo ? (
            <li key={match.id} aria-current="page" className="truncate font-semibold text-fg">
              {match.handle.titulo}
            </li>
          ) : (
            <li key={match.id} className="flex items-center gap-1.5">
              <Link to={match.pathname} className="text-fg-muted transition-colors hover:text-fg">
                {match.handle.titulo}
              </Link>
              <ChevronRight className="size-3.5 text-fg-subtle" aria-hidden="true" />
            </li>
          )
        })}
      </ol>
    </nav>
  )
}
