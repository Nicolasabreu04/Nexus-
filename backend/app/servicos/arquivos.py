"""Validação dos arquivos enviados (antes de qualquer gravação)."""

import hashlib
from dataclasses import dataclass
from pathlib import PurePath

from app.core.config import obter_configuracoes
from app.core.erros import ErroDeNegocio
from app.regras.documentos import EXTENSOES_ACEITAS


@dataclass(frozen=True)
class ArquivoRecebido:
    nome: str
    conteudo: bytes

    @property
    def extensao(self) -> str:
        return PurePath(self.nome).suffix.lower().removeprefix(".")

    @property
    def sha256(self) -> str:
        return hashlib.sha256(self.conteudo).hexdigest()


def validar_arquivo(arquivo: ArquivoRecebido) -> None:
    """Confere extensão, tamanho e se o conteúdo é mesmo um PDF ou XML.

    A checagem do conteúdo evita que um arquivo qualquer renomeado para ".pdf" seja aceito.
    """
    limite_mb = obter_configuracoes().tamanho_maximo_arquivo_mb
    if arquivo.extensao not in EXTENSOES_ACEITAS:
        raise ErroDeNegocio(f'"{arquivo.nome}": envie um arquivo PDF ou XML.', campo="arquivo")
    if not arquivo.conteudo:
        raise ErroDeNegocio(f'"{arquivo.nome}" está vazio.', campo="arquivo")
    if len(arquivo.conteudo) > limite_mb * 1024 * 1024:
        raise ErroDeNegocio(f'"{arquivo.nome}" passa do limite de {limite_mb} MB.', campo="arquivo")

    inicio = arquivo.conteudo[:1024]
    if arquivo.extensao == "pdf" and b"%PDF-" not in inicio:
        raise ErroDeNegocio(f'"{arquivo.nome}" não é um PDF válido.', campo="arquivo")
    if arquivo.extensao == "xml" and not inicio.lstrip(b"\xef\xbb\xbf \t\r\n").startswith(b"<"):
        raise ErroDeNegocio(f'"{arquivo.nome}" não é um XML válido.', campo="arquivo")
