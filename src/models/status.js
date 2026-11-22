/**
 * Status possíveis de um documento fiscal.
 * A chave é o valor persistido (e, futuramente, o enum da API).
 * `tom` corresponde aos tons do componente Badge.
 */
export const STATUS_DOCUMENTO = {
  processado: { rotulo: 'Processado', tom: 'success' },
  pendente: { rotulo: 'Pendente', tom: 'warning' },
  em_conferencia: { rotulo: 'Em conferência', tom: 'info' },
  inconsistente: { rotulo: 'Com inconsistência', tom: 'danger' },
}
