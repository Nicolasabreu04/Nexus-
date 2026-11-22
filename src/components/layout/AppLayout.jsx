import { Suspense, useState } from 'react'
import { Outlet, ScrollRestoration } from 'react-router'
import { toast } from 'sonner'
import { SidebarProvider } from '../../context/SidebarContext.jsx'
import { useAuth } from '../../hooks/useAuth.js'
import { usePageMeta } from '../../hooks/usePageMeta.js'
import { usePreferencias } from '../../hooks/usePreferencias.js'
import { Header } from '../header/Header.jsx'
import { Sidebar } from '../sidebar/Sidebar.jsx'
import { Button } from '../ui/Button.jsx'
import { Modal } from '../ui/Modal.jsx'
import { PageSkeleton } from './PageSkeleton.jsx'

/** Estrutura administrativa: sidebar + header + conteúdo da rota atual. */
export function AppLayout() {
  const { sair } = useAuth()
  const { titulo } = usePageMeta()
  const { preferencias } = usePreferencias()
  const { nomeSistema } = preferencias
  const [confirmandoSaida, setConfirmandoSaida] = useState(false)

  async function confirmarSaida() {
    setConfirmandoSaida(false)
    await sair()
    toast.info('Sessão encerrada.', {
      description: 'Ambiente de demonstração: o login será implementado junto com o backend.',
    })
  }

  return (
    <SidebarProvider>
      <title>{titulo ? `${titulo} · ${nomeSistema}` : nomeSistema}</title>

      <a
        href="#conteudo"
        className="sr-only z-[70] rounded-md bg-primary px-3 py-2 text-sm font-medium text-primary-fg focus:not-sr-only focus:fixed focus:left-3 focus:top-3"
      >
        Pular para o conteúdo
      </a>

      <div className="flex min-h-screen">
        <Sidebar onLogout={() => setConfirmandoSaida(true)} />

        <div className="flex min-w-0 flex-1 flex-col">
          <Header onLogout={() => setConfirmandoSaida(true)} />
          <main id="conteudo" className="mx-auto w-full max-w-[1400px] flex-1 animate-fade-in px-4 py-6 sm:px-6 lg:px-8">
            {/* A chave recria a página quando o formato de data muda, para reexibir todas as datas. */}
            <Suspense key={preferencias.formatoData} fallback={<PageSkeleton />}>
              <Outlet />
            </Suspense>
          </main>
        </div>
      </div>

      <Modal
        open={confirmandoSaida}
        onClose={() => setConfirmandoSaida(false)}
        size="sm"
        title={`Sair do ${nomeSistema}?`}
        description="Você precisará entrar novamente para acessar o sistema."
        footer={
          <>
            <Button variant="secondary" onClick={() => setConfirmandoSaida(false)}>
              Cancelar
            </Button>
            <Button variant="danger" onClick={confirmarSaida}>
              Sair
            </Button>
          </>
        }
      />

      <ScrollRestoration />
    </SidebarProvider>
  )
}
