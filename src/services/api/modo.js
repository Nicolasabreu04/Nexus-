/**
 * De onde vêm os dados:
 *
 * - modo OFFLINE (padrão): tudo fica no navegador (localStorage), com dados de
 *   demonstração. Não precisa do backend — ideal para apresentar o protótipo.
 * - modo SERVIDOR: os serviços chamam a API FastAPI (backend/). Ligado quando a
 *   variável VITE_API_URL está definida — `npm run dev:api` usa o arquivo .env.api.
 *
 * Os componentes e hooks não sabem em qual modo estão: só a camada de serviços muda.
 */
export const URL_API = (import.meta.env.VITE_API_URL ?? '').replace(/\/$/, '')
export const MODO_API = Boolean(URL_API)
