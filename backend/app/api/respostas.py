"""Respostas de erro documentadas no /docs (formato único {mensagem, campo})."""

from app.core.erros import RespostaErro

ERROS_LEITURA = {404: {"model": RespostaErro, "description": "Registro não encontrado"}}

ERROS_CADASTRO = {
    409: {"model": RespostaErro, "description": "Sigla, nome padronizado ou CNPJ já cadastrado"},
    422: {"model": RespostaErro, "description": "Dados inválidos ou regra de negócio violada"},
}
