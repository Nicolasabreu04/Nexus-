import { CircleAlert, FilePlus2, FileSearch, Files, RefreshCw } from 'lucide-react'
import { useNavigate } from 'react-router'
import { PageHeader } from '../components/layout/PageHeader.jsx'
import { Paginacao } from '../components/tables/Paginacao.jsx'
import { Button } from '../components/ui/Button.jsx'
import { Card } from '../components/ui/Card.jsx'
import { EmptyState } from '../components/ui/EmptyState.jsx'
import { Select } from '../components/ui/Select.jsx'
import { ConferenciaDocumento } from '../features/documentos/ConferenciaDocumento.jsx'
import { DocumentoDetalhes } from '../features/documentos/DocumentoDetalhes.jsx'
import { FiltrosDocumentos } from '../features/documentos/FiltrosDocumentos.jsx'
import { InconsistenciaDocumento } from '../features/documentos/InconsistenciaDocumento.jsx'
import { ORDENACOES } from '../features/documentos/filtrosDocumentos.js'
import { TabelaDocumentos, TabelaDocumentosSkeleton } from '../features/documentos/TabelaDocumentos.jsx'
import { useDocumentos } from '../features/documentos/useDocumentos.js'
import { useCopiar } from '../hooks/useCopiar.js'
import { usePageMeta } from '../hooks/usePageMeta.js'
import { formatarNumero } from '../utils/formatters.js'

export default function Documentos() {
  const { titulo, descricao } = usePageMeta()
  const navigate = useNavigate()
  const { copiar } = useCopiar()
  const lista = useDocumentos()
  const { paginaAtual, documentoAberto } = lista
  const atualizando = lista.carregando && lista.carregado

  return (
    <>
      <PageHeader
        title={titulo}
        description={descricao}
        actions={
          <>
            <Button variant="secondary" onClick={lista.recarregar} loading={atualizando} disabled={lista.carregando}>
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

      <Card className="overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <Files className="size-4 text-fg-muted" aria-hidden="true" />
            <h2 className="text-sm font-semibold text-fg">Documentos registrados</h2>
            {lista.carregado && (
              <span className="text-[13px] text-fg-muted" aria-live="polite">
                {lista.filtrados.length === lista.total
                  ? `${formatarNumero(lista.total)} no total`
                  : `${formatarNumero(lista.filtrados.length)} de ${formatarNumero(lista.total)}`}
              </span>
            )}
          </div>
          <label className="flex items-center gap-2 text-[13px] text-fg-muted">
            Ordenar por
            <Select
              value={lista.ordem}
              onChange={(event) => lista.mudarOrdem(event.target.value)}
              className="h-8 w-56 text-[13px]"
            >
              {ORDENACOES.map((opcao) => (
                <option key={opcao.valor} value={opcao.valor}>
                  {opcao.rotulo}
                </option>
              ))}
            </Select>
          </label>
        </div>

        <FiltrosDocumentos
          filtros={lista.filtros}
          opcoes={lista.opcoes}
          ativos={lista.filtrosAtivos}
          onFiltrar={lista.definirFiltros}
          onLimpar={lista.limparFiltros}
        />

        {lista.erro && (
          <EmptyState
            icon={CircleAlert}
            title="Não foi possível carregar os documentos"
            description="Verifique sua conexão e tente novamente."
            action={<Button onClick={lista.recarregar}>Tentar novamente</Button>}
          />
        )}

        {!lista.erro && !lista.carregado && <TabelaDocumentosSkeleton />}

        {lista.carregado && lista.filtrados.length === 0 && (
          <EmptyState
            icon={FileSearch}
            title={lista.total === 0 ? 'Nenhum documento registrado' : 'Nenhum documento encontrado'}
            description={
              lista.total === 0
                ? 'Os documentos processados na tela Nova Nota Fiscal aparecerão aqui.'
                : 'Nenhum documento corresponde aos filtros aplicados. Ajuste ou limpe os filtros.'
            }
            action={
              lista.total === 0 ? (
                <Button onClick={() => navigate('/nova-nota')}>Processar uma nota</Button>
              ) : (
                <Button variant="secondary" onClick={lista.limparFiltros}>
                  Limpar filtros
                </Button>
              )
            }
          />
        )}

        {lista.carregado && lista.filtrados.length > 0 && (
          <>
            <TabelaDocumentos
              documentos={paginaAtual.itens}
              cadastroFornecedor={lista.cadastroFornecedor}
              onAbrir={lista.abrirDocumento}
              onCopiar={copiar}
              onAcao={lista.iniciarAcao}
              onEnviarConferencia={lista.enviarConferencia}
            />
            <Paginacao
              pagina={paginaAtual.pagina}
              totalPaginas={paginaAtual.totalPaginas}
              total={lista.filtrados.length}
              inicio={paginaAtual.inicio}
              quantidade={paginaAtual.itens.length}
              porPagina={lista.porPagina}
              onPagina={lista.mudarPagina}
              onPorPagina={lista.mudarPorPagina}
              rotuloItens="documentos"
            />
          </>
        )}
      </Card>

      <DocumentoDetalhes
        documento={documentoAberto}
        aba={lista.abaAberta}
        onAba={lista.trocarAba}
        onFechar={lista.fecharDocumento}
        onAcao={lista.iniciarAcao}
        onEnviarConferencia={lista.enviarConferencia}
        filial={documentoAberto && lista.cadastroFilial(documentoAberto.filial)}
        fornecedor={documentoAberto && lista.cadastroFornecedor(documentoAberto.fornecedor)}
      />

      <ConferenciaDocumento
        documento={lista.acao?.tipo === 'conferir' ? lista.acao.documento : null}
        filiais={lista.opcoes.filiais}
        onConfirmar={lista.confirmarConferencia}
        onFechar={lista.cancelarAcao}
      />
      <InconsistenciaDocumento
        documento={lista.acao?.tipo === 'inconsistencia' ? lista.acao.documento : null}
        onConfirmar={lista.confirmarInconsistencia}
        onFechar={lista.cancelarAcao}
      />
    </>
  )
}
