"""Leitura dos arquivos enviados pelas rotas (multipart/form-data)."""

from fastapi import UploadFile

from app.core.config import obter_configuracoes
from app.core.erros import ErroDeNegocio
from app.servicos.arquivos import ArquivoRecebido


def ler_upload(upload: UploadFile) -> ArquivoRecebido:
    """Lê o arquivo sem carregar mais do que o limite (+1 byte, para saber se passou)."""
    limite = obter_configuracoes().tamanho_maximo_arquivo_mb * 1024 * 1024
    conteudo = upload.file.read(limite + 1)
    nome = (upload.filename or "").replace("\\", "/").rsplit("/", 1)[-1].strip()
    if not nome:
        raise ErroDeNegocio("Arquivo sem nome.", campo="arquivo")
    return ArquivoRecebido(nome=nome, conteudo=conteudo)
