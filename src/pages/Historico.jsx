import { CircleAlert, History, RefreshCw, SearchX } from 'lucide-react'
import { PageHeader } from '../components/layout/PageHeader.jsx'
import { Button } from '../components/ui/Button.jsx'
import { Card } from '../components/ui/Card.jsx'
import { EmptyState } from '../components/ui/EmptyState.jsx'
import { Skeleton } from '../components/ui/Skeleton.jsx'
import { FiltrosHistorico } from '../features/historico/FiltrosHistorico.jsx'
import { LinhaDoTempo, LinhaDoTempoSkeleton } from '../features/historico/LinhaDoTempo.jsx'
import { ResumoHistorico } from '../features/historico/ResumoHistorico.jsx'
import { useHistorico } from '../features/historico/useHistorico.js'
import { usePageMeta } from '../hooks/usePageMeta.js'

export default function Historico() {
  const { titulo, descricao } = usePageMeta()
  const historico = useHistorico()
  const atualizando = historico.carregando && historico.carregado

  return (
    <>
      <PageHeader
        title={titulo}
        description={descricao}
        actions={
          <Button variant="secondary" onClick={historico.recarregar} loading={atualizando} disabled={historico.carregando}>
            {!atualizando && <RefreshCw />}
            Atualizar
          </Button>
        }
      />

      {historico.carregado ? (
        <ResumoHistorico resumo={historico.resumo} />
      ) : (
        <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4" aria-hidden="true">
          {Array.from({ length: 4 }, (_, i) => (
            <Skeleton key={i} className="h-[66px] rounded-lg" />
          ))}
        </div>
      )}

      {/* overflow-clip (e não hidden) mantém os cabeçalhos de dia "grudados" ao rolar. */}
      <Card className="overflow-clip">
        <div className="flex items-center gap-2.5 border-b border-line px-5 py-3.5">
          <History className="size-4 text-fg-muted" aria-hidden="true" />
          <h2 className="text-sm font-semibold text-fg">Linha do tempo</h2>
        </div>

        <FiltrosHistorico
          filtros={historico.filtros}
          opcoesFiliais={historico.opcoesFiliais}
          ativos={historico.filtrosAtivos}
          onFiltrar={historico.definirFiltros}
          onLimpar={historico.limparFiltros}
        />

        {historico.erro && (
          <EmptyState
            icon={CircleAlert}
            title="Não foi possível carregar o histórico"
            description="Verifique sua conexão e tente novamente."
            action={<Button onClick={historico.recarregar}>Tentar novamente</Button>}
          />
        )}

        {!historico.erro && !historico.carregado && <LinhaDoTempoSkeleton />}

        {historico.carregado && historico.filtrados.length === 0 && (
          <EmptyState
            icon={SearchX}
            title="Nenhuma operação encontrada"
            description="Não há operações para os filtros selecionados. Experimente ampliar o período."
            action={
              <Button variant="secondary" onClick={historico.limparFiltros}>
                Limpar filtros
              </Button>
            }
          />
        )}

        {historico.carregado && historico.filtrados.length > 0 && (
          <LinhaDoTempo key={historico.chaveFiltros} grupos={historico.grupos} total={historico.filtrados.length} />
        )}
      </Card>
    </>
  )
}
