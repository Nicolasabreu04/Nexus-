"""Recomeçar do zero: apaga o banco, os arquivos das notas e os e-mails gravados.

    npm run api:zerar

Antes de apagar, faz um backup completo (npm run api:backup), por segurança.
A API precisa estar DESLIGADA (feche o terminal do `npm run api`): com ela ligada,
o Windows não deixa apagar o arquivo do banco.

Na próxima vez que a API subir, o banco é criado de novo, vazio. Com
DADOS_DEMONSTRATIVOS=false no .env, nada de exemplo é criado: a tela de login
oferece criar a conta do administrador (primeiro acesso).
"""

import shutil
import sys
from pathlib import Path

from app.core.config import obter_configuracoes
from app.db.backup import fazer_backup


def _banco() -> Path | None:
    url = obter_configuracoes().url_banco
    return Path(url.removeprefix("sqlite:///")) if url.startswith("sqlite:///") else None


def zerar() -> None:
    config = obter_configuracoes()
    banco = _banco()
    if banco is None:
        sys.exit("Este comando só funciona com o banco SQLite. Com PostgreSQL, apague o banco pelo próprio PostgreSQL.")

    # Confere se a API está desligada: com ela ligada, o arquivo do banco fica travado.
    if banco.exists():
        teste = banco.with_suffix(".verificando")
        try:
            banco.rename(teste)
            teste.rename(banco)
        except PermissionError:
            sys.exit("A API está ligada. Feche o terminal do `npm run api` e rode `npm run api:zerar` de novo.")

    if banco.exists() or config.pasta_arquivos.exists():
        print("Backup antes de apagar:", fazer_backup())

    # Só o ARQUIVO do banco (e seus arquivos auxiliares do SQLite), nunca a pasta onde ele está:
    # ali podem estar outras coisas, como os próprios backups.
    for arquivo in (banco, Path(f"{banco}-journal"), Path(f"{banco}-wal"), Path(f"{banco}-shm")):
        if arquivo.exists():
            arquivo.unlink()
            print("Apagado:", arquivo)
    for pasta in (config.pasta_arquivos, config.pasta_emails):
        if pasta.exists() and pasta.resolve() != config.pasta_backups.resolve():
            shutil.rmtree(pasta)
            print("Apagado:", pasta)
    print("Pronto. Rode `npm run api` para começar com o sistema vazio.")
    if config.dados_demonstrativos:
        print("Atenção: DADOS_DEMONSTRATIVOS=true no .env — a API vai criar os dados de exemplo de novo.")


if __name__ == "__main__":
    zerar()
