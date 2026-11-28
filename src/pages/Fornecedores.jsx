import { CircleAlert, Plus, SearchX, Truck } from 'lucide-react'
import { BarraCadastro } from '../components/cadastros/BarraCadastro.jsx'
import { ConfirmarStatusModal } from '../components/cadastros/ConfirmarStatusModal.jsx'
import { ModalFormulario } from '../components/cadastros/ModalFormulario.jsx'
import { PageHeader } from '../components/layout/PageHeader.jsx'
import { Paginacao } from '../components/tables/Paginacao.jsx'
import { Button } from '../components/ui/Button.jsx'
import { Card } from '../components/ui/Card.jsx'
import { EmptyState } from '../components/ui/EmptyState.jsx'
import { Skeleton } from '../components/ui/Skeleton.jsx'
import { AvisoSemCadastro } from '../features/fornecedores/AvisoSemCadastro.jsx'
import { DetalhesFornecedor } from '../features/fornecedores/DetalhesFornecedor.jsx'
import { FormularioFornecedor } from '../features/fornecedores/FormularioFornecedor.jsx'
import { TabelaFornecedores } from '../features/fornecedores/TabelaFornecedores.jsx'
import { useAuth } from '../hooks/useAuth.js'
import { useCadastro } from '../hooks/useCadastro.js'
import { usePageMeta } from '../hooks/usePageMeta.js'
import { useServico } from '../hooks/useServico.js'
import {
  alterarStatusFornecedor,
  atualizarFornecedor,
  criarFornecedor,
  listarFornecedores,
  listarFornecedoresSemCadastro,
} from '../services/fornecedoresService.js'

const CONFIG = {
  listar: listarFornecedores,
  colecoes: ['fornecedores', 'documentos'],
  criar: criarFornecedor,
  atualizar: atualizarFornecedor,
  alterarStatus: alterarStatusFornecedor,
  campoAtivo: 'ativo',
  textosBusca: (f) => [f.nome, f.nomePadronizado, f.cnpj],
  descrever: (f) => `${f.nome} (${f.nomePadronizado})`,
}

export default function Fornecedores() {
  const { titulo, descricao } = usePageMeta()
  const cadastro = useCadastro(CONFIG)
  // Perfil administrativo consulta; só o administrador cadastra, edita e desativa.
  const { administrador } = useAuth()
  const semCadastro = useServico(listarFornecedoresSemCadastro, { recarregarQuando: ['fornecedores', 'documentos'] })
  const { paginaAtual, formulario } = cadastro

  async function salvar(dados) {
    await cadastro.salvar(dados)
    semCadastro.recarregar()
  }

  return (
    <>
      <PageHeader
        title={titulo}
        description={descricao}
        actions={
          administrador && (
          <Button onClick={() => cadastro.abrirCriacao()}>
            <Plus />
            Adicionar Fornecedor
          </Button>
          )
        }
      />

      <AvisoSemCadastro
        fornecedores={semCadastro.dados}
        onCadastrar={administrador ? (f) => cadastro.abrirCriacao({ nome: f.nomePadronizado, nomePadronizado: f.nomePadronizado }) : undefined}
      />

      <Card className="overflow-hidden">
        <BarraCadastro
          icon={Truck}
          titulo="Fornecedores"
          rotulos={{ ativos: 'Ativos', inativos: 'Inativos' }}
          total={cadastro.todos.length}
          exibidos={cadastro.filtrados.length}
          filtros={cadastro.filtros}
          ativos={cadastro.filtrosAtivos}
          onFiltrar={cadastro.definirFiltros}
          onLimpar={cadastro.limparFiltros}
          placeholderBusca="Buscar fornecedor…"
        />

        {cadastro.erro && (
          <EmptyState
            icon={CircleAlert}
            title="Não foi possível carregar os fornecedores"
            action={<Button onClick={cadastro.recarregar}>Tentar novamente</Button>}
          />
        )}

        {!cadastro.erro && !cadastro.carregado && (
          <div className="space-y-3 p-5" aria-busy="true">
            {Array.from({ length: 6 }, (_, i) => (
              <Skeleton key={i} className="h-9" />
            ))}
          </div>
        )}

        {cadastro.carregado && cadastro.filtrados.length === 0 && (
          <EmptyState
            icon={SearchX}
            title="Nenhum fornecedor encontrado"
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
            <TabelaFornecedores
              fornecedores={paginaAtual.itens}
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
              rotuloItens="fornecedores"
            />
          </>
        )}
      </Card>

      <ModalFormulario
        aberto={Boolean(formulario)}
        titulo={formulario?.item ? `Editar ${formulario.item.nome}` : 'Adicionar fornecedor'}
        descricao="O nome padronizado é o que aparece no nome dos arquivos renomeados."
        formId="form-fornecedor"
        salvando={cadastro.salvando}
        rotuloSalvar={formulario?.item ? 'Salvar alterações' : 'Adicionar fornecedor'}
        onFechar={cadastro.fecharFormulario}
      >
        {formulario && (
          <FormularioFornecedor
            id="form-fornecedor"
            fornecedor={formulario.item}
            valoresIniciais={formulario.valoresIniciais}
            onSalvar={salvar}
          />
        )}
      </ModalFormulario>

      <DetalhesFornecedor
        fornecedor={cadastro.detalhes}
        onFechar={cadastro.fecharDetalhes}
        onEditar={
          administrador &&
          ((fornecedor) => {
          cadastro.fecharDetalhes()
          cadastro.abrirEdicao(fornecedor)
          })
        }
      />

      <ConfirmarStatusModal
        alvo={cadastro.alvoStatus && { titulo: cadastro.alvoStatus.nome, ativo: cadastro.alvoStatus.ativo }}
        efeitoDesativar="O fornecedor deixará de ser sugerido na Nova Nota Fiscal."
        processando={cadastro.alterandoStatus}
        onConfirmar={cadastro.confirmarAlteracaoStatus}
        onCancelar={cadastro.cancelarAlteracaoStatus}
      />
    </>
  )
}
