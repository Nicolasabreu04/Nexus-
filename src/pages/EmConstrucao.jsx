import { Hammer } from 'lucide-react'
import { useSearchParams } from 'react-router'
import { PageHeader } from '../components/layout/PageHeader.jsx'
import { Badge } from '../components/ui/Badge.jsx'
import { Card } from '../components/ui/Card.jsx'
import { EmptyState } from '../components/ui/EmptyState.jsx'
import { usePageMeta } from '../hooks/usePageMeta.js'

/**
 * Página provisória usada pelas rotas cujas telas ainda serão construídas.
 * Cada etapa substitui esta página pela tela real no roteador.
 */
export default function EmConstrucao() {
  const { titulo, descricao, etapa } = usePageMeta()
  const [params] = useSearchParams()
  const termo = params.get('q')

  return (
    <>
      <PageHeader title={titulo} description={descricao} />
      <Card>
        <EmptyState
          icon={Hammer}
          title="Tela em construção"
          description={`Esta tela será desenvolvida na Etapa ${etapa}. O layout, a navegação e o cabeçalho já estão funcionando.`}
          action={termo && <Badge tone="info">Pesquisa recebida: “{termo}”</Badge>}
        />
      </Card>
    </>
  )
}
