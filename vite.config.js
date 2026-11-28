import process from 'node:process'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  // Modo servidor (npm run dev:api): as chamadas a /api vão para a API FastAPI.
  // O navegador fala só com o Vite, então não há configuração de CORS a fazer.
  const destinoApi = loadEnv(mode, process.cwd(), '').API_DESTINO ?? 'http://localhost:8000'
  const proxy = { '/api': { target: destinoApi, changeOrigin: true } }

  return {
    plugins: [react(), tailwindcss()],
    server: { proxy },
    preview: { proxy },
    // Testes automatizados (Vitest): npm test
    test: {
      include: ['tests/**/*.test.{js,jsx}'],
      environment: 'node',
    },
  }
})
