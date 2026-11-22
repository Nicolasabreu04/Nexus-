import { CalendarClock, CircleAlert, ClipboardList, FileCheck2, FilePlus2, Inbox, RefreshCw } from 'lucide-react'
import { useNavigate } from 'react-router'
import { StatCard } from '../components/cards/StatCard.jsx'
import { DepartmentDistribution } from '../components/charts/DepartmentDistribution.jsx'
import { ProcessingChart } from '../components/charts/ProcessingChart.jsx'
import { PageHeader } from '../components/layout/PageHeader.jsx'
import { Button } from '../components/ui/Button.jsx'
import { Card } from '../components/ui/Card.jsx'
import { EmptyState } from '../components/ui/EmptyState.jsx'
import { AtividadesRecentes } from '../features/dashboard/AtividadesRecentes.jsx'
import { DashboardSkeleton } from '../features/dashboard/DashboardSkeleton.jsx'
import { PainelPendencias } from '../features/dashboard/PainelPendencias.jsx'
import { useDashboard } from '../hooks/useDashboard.js'
import { usePageMeta } from '../hooks/usePageMeta.js'

export default function Dashboard() {
  const { titulo, descricao } = usePageMeta()
  const { dados, carregando, erro, recarregar } = useDashboard()
  const navigate = useNavigate()
  const atualizando = carregando && dados !== null

  return (
    <>
      <PageHeader
        title={titulo}
        description={descricao}
        actions={
          <>
            <Button variant="secondary" onClick={recarregar} loading={atualizando} disabled={carregando}>
              {!atualizando && <RefreshCw />}
              Atualizar
            </Button>
            <Button onClick={() => navigate('/nova-nota')}>
              <FilePlus2 />
              Nova Nota Fiscal
            </Button>
          </>
        }
      />

      {erro && (
        <Card>
          <EmptyState
            icon={CircleAlert}
            title="Não foi possível carregar a visão geral"
            description="Verifique sua conexão e tente novamente."
            action={<Button onClick={recarregar}>Tentar novamente</Button>}
          />
        </Card>
      )}

      {!erro && !dados && <DashboardSkeleton />}

      {dados && (
        <div className="space-y-4">
          <section aria-label="Indicadores principais" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              titulo="Notas Recebidas"
              valor={dados.indicadores.recebidas.valor}
              descricao="Recebidas neste mês"
              icon={Inbox}
              variacao={dados.indicadores.recebidas.variacao}
              comparativo="vs. mesmo período do mês anterior"
            />
            <StatCard
              titulo="Notas Processadas"
              valor={dados.indicadores.processadas.valor}
              descricao="Classificadas e renomeadas neste mês"
              icon={FileCheck2}
              variacao={dados.indicadores.processadas.variacao}
              comparativo="vs. mesmo período do mês anterior"
            />
            <StatCard
              titulo="Pendentes de Conferência"
              valor={dados.indicadores.pendentes.valor}
              descricao="Aguardando conferência ou revisão"
              icon={ClipboardList}
              variacao={dados.indicadores.pendentes.variacao}
              comparativo="vs. semana anterior"
              crescimentoBom={false}
            />
            <StatCard
              titulo="Vencimento Próximo"
              valor={dados.indicadores.vencimentoProximo.valor}
              descricao="Vencem nos próximos 7 dias"
              icon={CalendarClock}
              tom="warning"
              variacao={dados.indicadores.vencimentoProximo.variacao}
              comparativo="vs. semana anterior"
              crescimentoBom={false}
            />
          </section>

          <div className="grid gap-4 lg:grid-cols-3">
            <div className="lg:col-span-2">
              <ProcessingChart dados={dados.processamentoMensal} />
            </div>
            <DepartmentDistribution {...dados.distribuicaoDepartamentos} />
          </div>

          <div className="grid items-start gap-4 xl:grid-cols-3">
            <div className="min-w-0 xl:col-span-2">
              <AtividadesRecentes documentos={dados.atividadesRecentes} />
            </div>
            <PainelPendencias pendencias={dados.pendencias} />
          </div>
        </div>
      )}
    </>
  )
}
