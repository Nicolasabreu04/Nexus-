/**
 * Preferências de interface do usuário (Configurações → Preferências gerais).
 * Ficam no navegador, como o tema: são escolhas pessoais de exibição,
 * não regras de negócio — por isso não passam pela API.
 */

export const PREFERENCIAS_PADRAO = {
  nomeSistema: 'NEXUS NF',
  formatoData: 'dd/MM/yyyy',
}

/** Formatos de exibição de data (padrões do date-fns). */
export const FORMATOS_DATA = [
  { valor: 'dd/MM/yyyy', rotulo: 'DD/MM/AAAA', descricao: 'Padrão brasileiro' },
  { valor: 'dd/MM/yy', rotulo: 'DD/MM/AA', descricao: 'Compacto' },
  { valor: 'dd MMM yyyy', rotulo: 'DD mmm AAAA', descricao: 'Mês por extenso abreviado' },
]
