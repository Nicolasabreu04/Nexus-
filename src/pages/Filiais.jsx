import { Building2, CircleAlert, Plus, SearchX } from 'lucide-react'
import { BarraCadastro } from '../components/cadastros/BarraCadastro.jsx'
import { ConfirmarStatusModal } from '../components/cadastros/ConfirmarStatusModal.jsx'
import { ModalFormulario } from '../components/cadastros/ModalFormulario.jsx'
import { PageHeader } from '../components/layout/PageHeader.jsx'
import { Paginacao } from '../components/tables/Paginacao.jsx'
import { Button } from '../components/ui/Button.jsx'
import { Card } from '../components/ui/Card.jsx'
import { EmptyState } from '../components/ui/EmptyState.jsx'
import { Skeleton } from '../components/ui/Skeleton.jsx'
import { DetalhesFilial } from '../features/filiais/DetalhesFilial.jsx'
import { FormularioFilial } from '../features/filiais/FormularioFilial.jsx'
import { TabelaFiliais } from '../features/filiais/TabelaFiliais.jsx'
import { useAuth } from '../hooks/useAuth.js'
import { useCadastro } from '../hooks/useCadastro.js'
import { usePageMeta } from '../hooks/usePageMeta.js'
import { TOTAL_FILIAIS_EMPRESA } from '../mocks/filiais.js'
import {
  alterarStatusFilial,
  atualizarFilial,
  criarFilial,
  listarFiliais,
} from '../services/filiaisService.js'

const CONFIG = {
  listar: listarFiliais,
  colecoes: ['filiais', 'documentos'],
  criar: criarFilial,
  atualizar: atualizarFilial,
  alterarStatus: alterarStatusFilial,
  campoAtivo: 'ativa',
  textosBusca: (f) => [f.nome, f.sigla, f.cidade, f.uf, f.cnpj],
  descrever: (f) => `${f.sigla} — ${f.nome}`,
}

/** Progresso do cadastro em relação às filiais da empresa. */
function CoberturaFiliais({ cadastradas }) {
  const percentual = Math.min(100, (cadastradas / TOTAL_FILIAIS_EMPRESA) * 100)
  return (
    <Card className="mb-4 flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:gap-6">
      <div className="shrink-0">
        <p className="text-[13px] text-fg-muted">
          <span className="text-lg font-semibold tabular-nums text-fg">{cadastradas}</span> de {TOTAL_FILIAIS_EMPRESA} filiais
          cadastradas
        </p>
      </div>
      <div className="flex-1">
        <div
          className="h-1.5 overflow-hidden rounded-full bg-surface-muted"
          role="progressbar"
          aria-label="Filiais cadastradas"
          aria-valuemin={0}
          aria-valuemax={TOTAL_FILIAIS_EMPRESA}
          aria-valuenow={cadastradas}
        >
          <div className="h-full rounded-full bg-primary transition-[width]" style={{ width: `${percentual}%` }} />
        </div>
        <p className="mt-1.5 text-xs text-fg-muted">
          Cadastre as demais filiais com sigla e CNPJ para que a Nova Nota Fiscal identifique o destino automaticamente.
        </p>
      </div>
    </Card>
  )
}

export default function Filiais() {
  const { titulo, descricao } = usePageMeta()
  const cadastro = useCadastro(CONFIG)
  // Perfil administrativo consulta; só o administrador cadastra, edita e desativa.
  const { administrador } = useAuth()
  const { paginaAtual, formulario } = cadastro

  return (
    <>
      <PageHeader
        title={titulo}
        description={descricao}
        actions={
          administrador && (
          <Button onClick={() => cadastro.abrirCriacao()}>
            <Plus />
            Adicionar Filial
          </Button>
          )
        }
      />

      {cadastro.carregado ? (
        <CoberturaFiliais cadastradas={cadastro.todos.length} />
      ) : (
        <Skeleton className="mb-4 h-[76px] rounded-lg" />
      )}

      <Card className="overflow-hidden">
        <BarraCadastro
          icon={Building2}
          titulo="Filiais"
          rotulos={{ ativos: 'Ativas', inativos: 'Inativas' }}
          total={cadastro.todos.length}
          exibidos={cadastro.filtrados.length}
          filtros={cadastro.filtros}
          ativos={cadastro.filtrosAtivos}
          onFiltrar={cadastro.definirFiltros}
          onLimpar={cadastro.limparFiltros}
          placeholderBusca="Buscar filial…"
        />

        {cadastro.erro && (
          <EmptyState
            icon={CircleAlert}
            title="Não foi possível carregar as filiais"
            action={<Button onClick={cadastro.recarregar}>Tentar novamente</Button>}
          />
        )}

        {!cadastro.erro && !cadastro.carregado && (
          <div className="space-y-3 p-5" aria-busy="true">
            {Array.from({ length: 5 }, (_, i) => (
              <Skeleton key={i} className="h-9" />
            ))}
          </div>
        )}

        {cadastro.carregado && cadastro.filtrados.length === 0 && (
          <EmptyState
            icon={SearchX}
            title="Nenhuma filial encontrada"
            description="Ajuste a pesquisa ou o filtro de situação."
            action={
              <Button variant="secondary" onClick={cadastro.limparFiltros}>
                Limpar filtros
              </Button>
            }
          />
        )}

        {cadastro.carregado && cadastro.filtrados.length > 0 && (
          <>
            <TabelaFiliais
              filiais={paginaAtual.itens}
              onEditar={administrador ? cadastro.abrirEdicao : undefined}
              onDetalhes={cadastro.abrirDetalhes}
              onAlterarStatus={administrador ? cadastro.pedirAlteracaoStatus : undefined}
            />
            <Paginacao
              pagina={paginaAtual.pagina}
              totalPaginas={paginaAtual.totalPaginas}
              total={cadastro.filtrados.length}
              inicio={paginaAtual.inicio}
              quantidade={paginaAtual.itens.length}
              porPagina={cadastro.porPagina}
              onPagina={cadastro.mudarPagina}
              rotuloItens="filiais"
            />
          </>
        )}
      </Card>

      <ModalFormulario
        aberto={Boolean(formulario)}
        titulo={formulario?.item ? `Editar filial ${formulario.item.sigla}` : 'Adicionar filial'}
        descricao="A sigla identifica a filial no nome dos arquivos e na estrutura de pastas."
        formId="form-filial"
        salvando={cadastro.salvando}
        rotuloSalvar={formulario?.item ? 'Salvar alterações' : 'Adicionar filial'}
        onFechar={cadastro.fecharFormulario}
      >
        {formulario && <FormularioFilial id="form-filial" filial={formulario.item} onSalvar={cadastro.salvar} />}
      </ModalFormulario>

      <DetalhesFilial
        filial={cadastro.detalhes}
        onFechar={cadastro.fecharDetalhes}
        onEditar={
          administrador &&
          ((filial) => {
          cadastro.fecharDetalhes()
          cadastro.abrirEdicao(filial)
          })
        }
      />

      <ConfirmarStatusModal
        alvo={cadastro.alvoStatus && { titulo: `a filial ${cadastro.alvoStatus.sigla}`, ativo: cadastro.alvoStatus.ativa }}
        efeitoDesativar="A filial deixará de aparecer na Nova Nota Fiscal."
        processando={cadastro.alterandoStatus}
        onConfirmar={cadastro.confirmarAlteracaoStatus}
        onCancelar={cadastro.cancelarAlteracaoStatus}
      />
    </>
  )
}
