import { lazy } from 'react'

/**
 * Telas já construídas, por caminho. As rotas ausentes daqui usam <EmConstrucao />.
 * A cada etapa, a nova página entra neste mapa.
 * Carregadas sob demanda (lazy): o código de cada tela só é baixado ao acessá-la.
 */
export const PAGINAS = {
  '/': lazy(() => import('../pages/Dashboard.jsx')),
  '/nova-nota': lazy(() => import('../pages/NovaNota.jsx')),
  '/lote': lazy(() => import('../pages/Lote.jsx')),
  '/documentos': lazy(() => import('../pages/Documentos.jsx')),
  '/historico': lazy(() => import('../pages/Historico.jsx')),
  '/filiais': lazy(() => import('../pages/Filiais.jsx')),
  '/fornecedores': lazy(() => import('../pages/Fornecedores.jsx')),
  '/usuarios': lazy(() => import('../pages/Usuarios.jsx')),
  '/configuracoes': lazy(() => import('../pages/Configuracoes.jsx')),
}
