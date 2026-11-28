import { CircleAlert, SearchX, UserPlus, Users } from 'lucide-react'
import { BarraCadastro } from '../components/cadastros/BarraCadastro.jsx'
import { ConfirmarStatusModal } from '../components/cadastros/ConfirmarStatusModal.jsx'
import { ModalFormulario } from '../components/cadastros/ModalFormulario.jsx'
import { PageHeader } from '../components/layout/PageHeader.jsx'
import { Paginacao } from '../components/tables/Paginacao.jsx'
import { Button } from '../components/ui/Button.jsx'
import { Card } from '../components/ui/Card.jsx'
import { EmptyState } from '../components/ui/EmptyState.jsx'
import { Skeleton } from '../components/ui/Skeleton.jsx'
import { FormularioUsuario } from '../features/usuarios/FormularioUsuario.jsx'
import { TabelaUsuarios } from '../features/usuarios/TabelaUsuarios.jsx'
import { useAuth } from '../hooks/useAuth.js'
import { useCadastro } from '../hooks/useCadastro.js'
import { usePageMeta } from '../hooks/usePageMeta.js'
import { alterarStatusUsuario, atualizarUsuario, criarUsuario, listarUsuarios } from '../services/usuariosService.js'

const CONFIG = {
  listar: listarUsuarios,
  colecoes: ['usuarios'],
  criar: criarUsuario,
  atualizar: atualizarUsuario,
  alterarStatus: alterarStatusUsuario,
  campoAtivo: 'ativo',
  textosBusca: (u) => [u.nome, u.email, u.cargo],
  descrever: (u) => u.nome,
}

export default function Usuarios() {
  const { titulo, descricao } = usePageMeta()
  const { usuario: logado } = useAuth()
  const cadastro = useCadastro(CONFIG)
  const { paginaAtual, formulario } = cadastro

  return (
    <>
      <PageHeader
        title={titulo}
        description={descricao}
        actions={
          <Button onClick={() => cadastro.abrirCriacao()}>
            <UserPlus />
            Adicionar usuário
          </Button>
        }
      />

      <Card className="overflow-hidden">
        <BarraCadastro
          icon={Users}
          titulo="Usuários"
          rotulos={{ ativos: 'Ativos', inativos: 'Inativos' }}
          total={cadastro.todos.length}
          exibidos={cadastro.filtrados.length}
          filtros={cadastro.filtros}
          ativos={cadastro.filtrosAtivos}
          onFiltrar={cadastro.definirFiltros}
          onLimpar={cadastro.limparFiltros}
          placeholderBusca="Buscar usuário…"
        />

        {cadastro.erro && (
          <EmptyState
            icon={CircleAlert}
            title="Não foi possível carregar os usuários"
            description={cadastro.erro.message}
            action={<Button onClick={cadastro.recarregar}>Tentar novamente</Button>}
          />
        )}
        {!cadastro.erro && !cadastro.carregado && (
          <div className="space-y-3 p-5" aria-busy="true">
            {Array.from({ length: 4 }, (_, i) => (
              <Skeleton key={i} className="h-11" />
            ))}
          </div>
        )}
        {cadastro.carregado && cadastro.filtrados.length === 0 && (
          <EmptyState icon={SearchX} title="Nenhum usuário encontrado" description="Ajuste a pesquisa ou o filtro de situação." />
        )}
        {cadastro.carregado && cadastro.filtrados.length > 0 && (
          <>
            <TabelaUsuarios
              usuarios={paginaAtual.itens}
              idLogado={logado.id}
              onEditar={cadastro.abrirEdicao}
              onAlterarStatus={cadastro.pedirAlteracaoStatus}
            />
            <Paginacao
              pagina={paginaAtual.pagina}
              totalPaginas={paginaAtual.totalPaginas}
              total={cadastro.filtrados.length}
              inicio={paginaAtual.inicio}
              quantidade={paginaAtual.itens.length}
              porPagina={cadastro.porPagina}
              onPagina={cadastro.mudarPagina}
              rotuloItens="usuários"
            />
          </>
        )}
      </Card>

      <ModalFormulario
        aberto={Boolean(formulario)}
        titulo={formulario?.item ? `Editar ${formulario.item.nome}` : 'Adicionar usuário'}
        descricao="O perfil define o que a pessoa pode fazer no sistema."
        formId="form-usuario"
        salvando={cadastro.salvando}
        rotuloSalvar={formulario?.item ? 'Salvar alterações' : 'Adicionar usuário'}
        onFechar={cadastro.fecharFormulario}
      >
        {formulario && <FormularioUsuario id="form-usuario" usuario={formulario.item} onSalvar={cadastro.salvar} />}
      </ModalFormulario>

      <ConfirmarStatusModal
        alvo={cadastro.alvoStatus && { titulo: cadastro.alvoStatus.nome, ativo: cadastro.alvoStatus.ativo }}
        efeitoDesativar="A pessoa perde o acesso na hora. O nome dela continua no histórico dos documentos."
        processando={cadastro.alterandoStatus}
        onConfirmar={cadastro.confirmarAlteracaoStatus}
        onCancelar={cadastro.cancelarAlteracaoStatus}
      />
    </>
  )
}
