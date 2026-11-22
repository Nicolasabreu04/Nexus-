import { Compass } from 'lucide-react'
import { useNavigate } from 'react-router'
import { Button } from '../components/ui/Button.jsx'
import { Card } from '../components/ui/Card.jsx'
import { EmptyState } from '../components/ui/EmptyState.jsx'

/** Endereço inexistente dentro do sistema (renderizado dentro do layout). */
export default function NotFound() {
  const navigate = useNavigate()

  return (
    <Card className="mt-6">
      <EmptyState
        icon={Compass}
        title="Página não encontrada"
        description="O endereço acessado não existe ou foi movido. Use o menu lateral ou volte para a visão geral."
        action={<Button onClick={() => navigate('/')}>Ir para a Visão Geral</Button>}
      />
    </Card>
  )
}
