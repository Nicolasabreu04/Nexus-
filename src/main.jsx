import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/inter'
import '@fontsource-variable/jetbrains-mono'
import './index.css'
import { AuthProvider } from './context/AuthContext.jsx'
import { PreferenciasProvider } from './context/PreferenciasContext.jsx'
import { ThemeProvider } from './context/ThemeContext.jsx'
import App from './App.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <ThemeProvider>
      <PreferenciasProvider>
        <AuthProvider>
          <App />
        </AuthProvider>
      </PreferenciasProvider>
    </ThemeProvider>
  </StrictMode>,
)
