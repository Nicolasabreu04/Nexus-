import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  // Testes automatizados (Vitest): npm test
  test: {
    include: ['tests/**/*.test.{js,jsx}'],
    environment: 'node',
  },
})
