"""Configurações da API, lidas de variáveis de ambiente ou do arquivo .env."""

from functools import lru_cache
from pathlib import Path
from typing import Annotated, Literal

from pydantic import field_validator
from pydantic_settings import BaseSettings, NoDecode, SettingsConfigDict

PASTA_BACKEND = Path(__file__).resolve().parents[2]


class Configuracoes(BaseSettings):
    model_config = SettingsConfigDict(env_file=PASTA_BACKEND / ".env", env_file_encoding="utf-8", extra="ignore")

    nome_sistema: str = "NEXUS NF"
    ambiente: Literal["desenvolvimento", "producao", "teste"] = "desenvolvimento"
    database_url: str = "sqlite:///./dados/nexus-nf.db"
    cors_origens: Annotated[list[str], NoDecode] = ["http://localhost:5173", "http://localhost:4173"]
    pasta_arquivos: Path = Path("./armazenamento")
    # Ao iniciar, aplica as migrações pendentes e, se o banco estiver vazio, insere os dados demonstrativos.
    preparar_banco_ao_iniciar: bool = True
    dados_demonstrativos: bool = True

    @field_validator("cors_origens", mode="before")
    @classmethod
    def separar_origens(cls, valor: object) -> object:
        if isinstance(valor, str):
            return [origem.strip() for origem in valor.split(",") if origem.strip()]
        return valor

    @field_validator("pasta_arquivos")
    @classmethod
    def resolver_pasta(cls, valor: Path) -> Path:
        # Caminhos relativos partem da pasta do backend, não de onde o comando foi executado.
        return valor if valor.is_absolute() else (PASTA_BACKEND / valor).resolve()

    @property
    def url_banco(self) -> str:
        """URL do banco com caminho do SQLite resolvido a partir da pasta do backend."""
        prefixo = "sqlite:///"
        if self.database_url.startswith(prefixo) and not self.database_url.startswith(prefixo + ":memory:"):
            caminho = Path(self.database_url.removeprefix(prefixo))
            if not caminho.is_absolute():
                caminho = (PASTA_BACKEND / caminho).resolve()
            caminho.parent.mkdir(parents=True, exist_ok=True)
            return f"{prefixo}{caminho.as_posix()}"
        return self.database_url


@lru_cache
def obter_configuracoes() -> Configuracoes:
    return Configuracoes()
