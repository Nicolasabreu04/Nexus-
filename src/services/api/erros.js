/**
 * Erro de regra de negócio (ex.: nota duplicada). A mensagem é segura para exibir
 * ao usuário. Com o backend, corresponderá às respostas 409/422 da API.
 */
export class ErroDeNegocio extends Error {
  constructor(mensagem) {
    super(mensagem)
    this.name = 'ErroDeNegocio'
  }
}
