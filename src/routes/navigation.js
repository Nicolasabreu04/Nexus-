import {
  Building2,
  FilePlus2,
  Files,
  FolderInput,
  History,
  LayoutDashboard,
  Settings,
  Truck,
  Users,
} from 'lucide-react'

/**
 * Fonte única da navegação: usada pela sidebar e pelo roteador.
 *
 * label     → texto no menu
 * titulo    → título da página e do breadcrumb (padrão: label)
 * descricao → subtítulo exibido no topo da página
 * busca     → placeholder do campo de pesquisa do header (ausente = sem pesquisa)
 * etapa     → etapa do cronograma em que a tela será construída
 * contador  → número exibido ao lado do item (ex.: documentos que exigem ação)
 */
export const NAV_GRUPOS = [
  {
    titulo: 'Operação',
    itens: [
      {
        to: '/',
        end: true,
        label: 'Visão Geral',
        icon: LayoutDashboard,
        descricao: 'Acompanhe e gerencie o processamento de documentos fiscais.',
        etapa: 3,
      },
      {
        to: '/nova-nota',
        label: 'Nova Nota Fiscal',
        icon: FilePlus2,
        descricao: 'Insira um documento fiscal para iniciar sua classificação e organização.',
        etapa: 4,
      },
      {
        to: '/lote',
        label: 'Notas em lote',
        icon: FolderInput,
        descricao: 'Envie várias notas de uma vez, confira a lista e baixe todas renomeadas em um ZIP.',
        etapa: 4,
      },
      {
        to: '/documentos',
        label: 'Documentos',
        icon: Files,
        descricao: 'Consulte e gerencie os documentos fiscais registrados no sistema.',
        busca: 'Buscar pelo número da NF…',
        contador: 'documentosEmAberto',
        etapa: 5,
      },
      {
        to: '/historico',
        label: 'Histórico',
        titulo: 'Histórico de Processamento',
        icon: History,
        descricao: 'Acompanhe as operações realizadas com os documentos fiscais.',
        busca: 'Buscar documento…',
        etapa: 5,
      },
    ],
  },
  {
    titulo: 'Cadastros',
    itens: [
      {
        to: '/filiais',
        label: 'Filiais',
        titulo: 'Gestão de Filiais',
        icon: Building2,
        descricao: 'Gerencie as filiais que recebem documentos fiscais.',
        busca: 'Buscar filial…',
        etapa: 6,
      },
      {
        to: '/fornecedores',
        label: 'Fornecedores',
        icon: Truck,
        descricao: 'Gerencie os fornecedores e seus nomes padronizados.',
        busca: 'Buscar fornecedor…',
        etapa: 6,
      },
    ],
  },
  {
    titulo: 'Sistema',
    itens: [
      {
        to: '/usuarios',
        label: 'Usuários',
        icon: Users,
        descricao: 'Quem acessa o sistema e com qual perfil.',
        busca: 'Buscar usuário…',
        somenteAdministrador: true,
        somenteServidor: true,
      },
      {
        to: '/configuracoes',
        label: 'Configurações',
        icon: Settings,
        descricao: 'Preferências gerais e organização dos documentos.',
        etapa: 7,
      },
    ],
  },
]

/**
 * O item aparece para este usuário?
 * somenteAdministrador → só para o perfil administrador;
 * somenteServidor      → só no modo servidor (ex.: usuários, que não existem no modo offline).
 */
export const itemVisivel = (item, { administrador, modoServidor }) =>
  (!item.somenteAdministrador || administrador) && (!item.somenteServidor || modoServidor)
