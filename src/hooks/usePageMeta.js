import { useMatches } from 'react-router'

/**
 * Metadados da página atual, definidos no `handle` de cada rota (routes/router.jsx):
 * { titulo, descricao, secao, busca, etapa }
 */
export function usePageMeta() {
  const matches = useMatches()
  return matches.findLast((match) => match.handle?.titulo)?.handle ?? {}
}
