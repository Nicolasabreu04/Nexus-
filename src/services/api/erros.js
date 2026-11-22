/**
 * Erro de regra de negócio (ex.: nota duplicada). A mensagem é segura para exibir
 * ao usuário. Com o backend, corresponderá às respostas 409/422 da API.
 *
 * `campo` (opcional) indica o campo do formulário responsável pelo erro,
 * para que a tela exiba a mensagem junto dele.
 */
export class ErroDeNegocio extends Error {
  constructor(mensagem, { campo } = {}) {
    super(mensagem)
    this.name = 'ErroDeNegocio'
    this.campo = campo ?? null
  }
}
