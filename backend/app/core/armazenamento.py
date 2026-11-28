"""Onde os arquivos das notas ficam guardados.

Estrutura dentro da pasta de armazenamento (configuração PASTA_ARQUIVOS):

    recebidos/{id-do-documento}.pdf             notas recebidas, ainda não classificadas
    DOCUMENTOS/{ÁREA}/{FILIAL}/{nome final}     notas classificadas e renomeadas

O banco guarda só o caminho RELATIVO; assim a pasta inteira pode ser movida para
outro disco (ou para um servidor de arquivos) mudando apenas a configuração.
"""

import shutil
from pathlib import Path, PurePosixPath

from app.core.config import obter_configuracoes


class Armazenamento:
    def __init__(self, raiz: Path):
        self.raiz = raiz.resolve()

    def caminho_absoluto(self, relativo: str) -> Path:
        caminho = (self.raiz / relativo).resolve()
        if not caminho.is_relative_to(self.raiz):  # nunca sair da pasta de armazenamento
            raise ValueError(f"Caminho fora do armazenamento: {relativo}")
        return caminho

    def existe(self, relativo: str | None) -> bool:
        return bool(relativo) and self.caminho_absoluto(relativo).is_file()

    def salvar(self, conteudo: bytes, relativo: str) -> str:
        destino = self.caminho_absoluto(relativo)
        destino.parent.mkdir(parents=True, exist_ok=True)
        destino.write_bytes(conteudo)
        return relativo

    def mover(self, origem: str, pasta: str, nome: str) -> str:
        """Move o arquivo para ``pasta/nome``. Se o nome já existir, acrescenta (2), (3)…"""
        destino_relativo = self._nome_livre(pasta, nome)
        destino = self.caminho_absoluto(destino_relativo)
        destino.parent.mkdir(parents=True, exist_ok=True)
        shutil.move(self.caminho_absoluto(origem), destino)
        return destino_relativo

    def remover(self, relativo: str | None) -> None:
        if relativo and (caminho := self.caminho_absoluto(relativo)).is_file():
            caminho.unlink()

    def _nome_livre(self, pasta: str, nome: str) -> str:
        base = PurePosixPath(pasta.strip("/"))
        candidato, n = base / nome, 2
        tronco, sufixo = PurePosixPath(nome).stem, PurePosixPath(nome).suffix
        while self.caminho_absoluto(str(candidato)).exists():
            candidato, n = base / f"{tronco} ({n}){sufixo}", n + 1
        return str(candidato)


def obter_armazenamento() -> Armazenamento:
    return Armazenamento(obter_configuracoes().pasta_arquivos)
