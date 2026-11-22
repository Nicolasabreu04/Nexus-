/**
 * Notificações demonstrativas. As datas são relativas ao momento em que a
 * aplicação é aberta, para a demonstração nunca parecer desatualizada.
 * Na Etapa 8 passam a ser derivadas dos documentos registrados.
 *
 * tipo: 'vencimento' | 'conferencia' | 'incompleta'
 */
const minutosAtras = (minutos) => new Date(Date.now() - minutos * 60_000).toISOString()

export const NOTIFICACOES_DEMO = [
  {
    id: 'ntf-1',
    tipo: 'vencimento',
    titulo: 'Vencimento em 2 dias',
    descricao: 'NF 784512 · ENEL · SEDE',
    criadaEm: minutosAtras(18),
    lida: false,
  },
  {
    id: 'ntf-2',
    tipo: 'conferencia',
    titulo: 'Nota aguardando conferência',
    descricao: 'NF 123456 · FRAPORT · SSA',
    criadaEm: minutosAtras(52),
    lida: false,
  },
  {
    id: 'ntf-3',
    tipo: 'incompleta',
    titulo: 'Informações incompletas',
    descricao: 'NF 556021 · número da OC não informado · MAO',
    criadaEm: minutosAtras(60 * 20),
    lida: true,
  },
]
