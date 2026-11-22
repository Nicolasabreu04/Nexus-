import { ErroDeNegocio } from '../services/api/erros.js'

/**
 * Exibe um erro de negócio junto do campo responsável (ex.: "sigla já cadastrada").
 * Retorna false quando o erro não é de um campo — quem chama decide como avisar.
 *
 * @param {import('react-hook-form').UseFormReturn} form
 */
export function exibirErroNoCampo(form, erro) {
  if (!(erro instanceof ErroDeNegocio) || !erro.campo) return false
  form.setError(erro.campo, { message: erro.message }, { shouldFocus: true })
  return true
}
