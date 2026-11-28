import { Suspense, useState } from 'react'
import { Navigate, Outlet, ScrollRestoration, useLocation } from 'react-router'
import { toast } from 'sonner'
import { SidebarProvider } from '../../context/SidebarContext.jsx'
import { FormularioTrocaSenha } from '../../features/conta/FormularioTrocaSenha.jsx'
import { TrocaSenhaObrigatoria } from '../../features/conta/TrocaSenhaObrigatoria.jsx'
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
  const { sair, autenticado, usuario, modoServidor } = useAuth()
  const { titulo } = usePageMeta()
  const { preferencias } = usePreferencias()
  const location = useLocation()
  const { nomeSistema } = preferencias
  const [confirmandoSaida, setConfirmandoSaida] = useState(false)
  const [trocandoSenha, setTrocandoSenha] = useState(false)

  // Modo servidor sem login: vai para a tela de login e volta para cá depois de entrar.
  if (!autenticado) return <Navigate to="/login" replace state={{ de: location.pathname + location.search }} />

  async function confirmarSaida() {
    setConfirmandoSaida(false)
    await sair()
    if (!modoServidor) {
      toast.info('Ambiente de demonstração (modo offline): não há login.', {
        description: 'Rode o sistema com o servidor (npm run dev:api) para usar login e perfis.',
      })
    }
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
          <Header onLogout={() => setConfirmandoSaida(true)} onTrocarSenha={() => setTrocandoSenha(true)} />
          <main id="conteudo" className="mx-auto w-full max-w-[1400px] flex-1 animate-fade-in px-4 py-6 sm:px-6 lg:px-8">
            {/* A chave recria a página quando o formato de data muda, para reexibir todas as datas. */}
            {usuario.deveTrocarSenha ? (
              <TrocaSenhaObrigatoria />
            ) : (
              <Suspense key={preferencias.formatoData} fallback={<PageSkeleton />}>
                <Outlet />
              </Suspense>
            )}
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

      <Modal
        open={trocandoSenha}
        onClose={() => setTrocandoSenha(false)}
        size="sm"
        title="Alterar senha"
        description="Os outros computadores em que você estiver conectado serão desconectados."
        footer={
          <>
            <Button variant="secondary" onClick={() => setTrocandoSenha(false)}>
              Cancelar
            </Button>
            <Button type="submit" form="troca-senha">
              Salvar nova senha
            </Button>
          </>
        }
      >
        {trocandoSenha && <FormularioTrocaSenha id="troca-senha" onConcluir={() => setTrocandoSenha(false)} />}
      </Modal>

      <ScrollRestoration />
    </SidebarProvider>
  )
}
