"""Configurações da API, lidas de variáveis de ambiente ou do arquivo .env."""

from functools import lru_cache
from pathlib import Path
from typing import Annotated, Literal
from zoneinfo import ZoneInfo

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
    pasta_backups: Path = Path("./backups")
    # E-mail ("Esqueci a senha"). Sem SMTP_HOST, as mensagens são gravadas em PASTA_EMAILS (.eml).
    url_sistema: str = "http://localhost:5173"  # endereço das telas, usado no link do e-mail
    smtp_host: str | None = None
    smtp_porta: int = 587
    smtp_usuario: str | None = None
    smtp_senha: str | None = None
    smtp_tls: bool = True
    smtp_remetente: str = "NEXUS NF <nao-responda@nexus-nf.local>"
    pasta_emails: Path = Path("./emails")
    validade_link_senha_minutos: int = 30
    # OCR de PDFs digitalizados (programa Tesseract; ver app/servicos/ocr.py)
    ocr_ativo: bool = True
    tesseract_cmd: str | None = None  # vazio: procura no PATH e no local padrão do Windows
    tessdata_dir: Path = Path("./tessdata")  # idioma português (baixado por npm run api:ocr)
    ocr_maximo_paginas: int = 3
    # Fuso da empresa: define o que é "hoje" nos filtros de período e de vencimento.
    fuso_horario: str = "America/Sao_Paulo"
    tamanho_maximo_arquivo_mb: int = 10
    maximo_arquivos_por_lote: int = 50
    # Login
    duracao_sessao_horas: int = 10  # um dia de trabalho; depois, é preciso entrar de novo
    tentativas_login: int = 5  # senhas erradas seguidas antes do bloqueio
    bloqueio_login_minutos: int = 15
    # Primeiro administrador (usado quando DADOS_DEMONSTRATIVOS=false e ainda não há usuários)
    admin_email: str | None = None
    admin_senha: str | None = None
    # Ao iniciar, aplica as migrações pendentes e, se o banco estiver vazio, insere os dados demonstrativos.
    preparar_banco_ao_iniciar: bool = True
    dados_demonstrativos: bool = True

    @field_validator("cors_origens", mode="before")
    @classmethod
    def separar_origens(cls, valor: object) -> object:
        if isinstance(valor, str):
            return [origem.strip() for origem in valor.split(",") if origem.strip()]
        return valor

    @field_validator("pasta_arquivos", "pasta_backups", "tessdata_dir", "pasta_emails")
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

    @property
    def fuso(self) -> ZoneInfo:
        return ZoneInfo(self.fuso_horario)


@lru_cache
def obter_configuracoes() -> Configuracoes:
    return Configuracoes()
