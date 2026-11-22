import { CircleAlert } from 'lucide-react'
import { isRouteErrorResponse, useRouteError } from 'react-router'
import { Logo } from '../components/brand/Logo.jsx'
import { Button } from '../components/ui/Button.jsx'
import { Card } from '../components/ui/Card.jsx'
import { EmptyState } from '../components/ui/EmptyState.jsx'

/**
 * Tela exibida quando uma página quebra (erro inesperado de renderização).
 * Fica fora do layout, pois o próprio layout pode ser a origem do erro.
 */
export default function RouteError() {
  const error = useRouteError()
  const detalhe = isRouteErrorResponse(error) ? `${error.status} ${error.statusText}` : error?.message

  return (
    <div className="grid min-h-screen place-items-center bg-canvas p-4">
      <div className="w-full max-w-lg space-y-6">
        <Logo className="justify-center" />
        <Card>
          <EmptyState
            icon={CircleAlert}
            title="Algo deu errado"
            description="Ocorreu um erro inesperado ao exibir esta tela. Recarregue a página; se o problema continuar, informe o suporte."
            action={<Button onClick={() => window.location.reload()}>Recarregar página</Button>}
          />
          {import.meta.env.DEV && detalhe && (
            <pre className="overflow-x-auto border-t border-line bg-surface-muted px-5 py-3 font-mono text-xs text-danger-fg">
              {detalhe}
            </pre>
          )}
        </Card>
      </div>
    </div>
  )
}
