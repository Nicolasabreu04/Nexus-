"""Backup do sistema: banco de dados + arquivos das notas, num único ZIP datado.

Executar (pode ser com a API rodando):
    npm run api:backup
ou, na pasta backend:
    .venv\\Scripts\\python.exe -m app.db.backup

O ZIP vai para PASTA_BACKUPS (padrão: backend/backups) com o nome
``nexus-nf_backup_AAAA-MM-DD_HHhMM.zip`` e contém:
    banco/nexus-nf.db                  cópia consistente do banco SQLite
    armazenamento/DOCUMENTOS/...       os arquivos renomeados

Para restaurar: pare a API, copie ``banco/nexus-nf.db`` para ``backend/dados/`` e o
conteúdo de ``armazenamento/`` para a pasta de arquivos; suba a API de novo.

Com PostgreSQL, o banco é salvo com a ferramenta do próprio PostgreSQL (pg_dump);
este comando continua guardando os arquivos.
"""

import sqlite3
import tempfile
import zipfile
from datetime import datetime
from pathlib import Path

from app.core.config import obter_configuracoes


def _caminho_sqlite(url: str) -> Path | None:
    prefixo = "sqlite:///"
    if url.startswith(prefixo) and ":memory:" not in url:
        return Path(url.removeprefix(prefixo))
    return None


def fazer_backup(destino: Path | None = None) -> Path:
    config = obter_configuracoes()
    destino = Path(destino or config.pasta_backups)
    destino.mkdir(parents=True, exist_ok=True)
    momento = datetime.now(config.fuso).strftime("%Y-%m-%d_%Hh%M")
    arquivo_zip = destino / f"nexus-nf_backup_{momento}.zip"

    with zipfile.ZipFile(arquivo_zip, "w", compression=zipfile.ZIP_DEFLATED) as zip_:
        banco = _caminho_sqlite(config.url_banco)
        if banco and banco.exists():
            with tempfile.TemporaryDirectory() as pasta_temporaria:
                copia = Path(pasta_temporaria) / banco.name
                # Cópia nativa do SQLite: consistente mesmo com a API gravando ao mesmo tempo.
                origem, alvo = sqlite3.connect(banco), sqlite3.connect(copia)
                with alvo:
                    origem.backup(alvo)
                origem.close()
                alvo.close()
                zip_.write(copia, f"banco/{banco.name}")

        raiz = config.pasta_arquivos
        if raiz.exists():
            for caminho in sorted(raiz.rglob("*")):
                if caminho.is_file():
                    zip_.write(caminho, f"armazenamento/{caminho.relative_to(raiz).as_posix()}")
    return arquivo_zip


if __name__ == "__main__":
    caminho = fazer_backup()
    tamanho = caminho.stat().st_size / (1024 * 1024)
    print(f"Backup criado: {caminho} ({tamanho:.1f} MB)")
