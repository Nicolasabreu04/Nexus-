from datetime import datetime

from sqlalchemy import Boolean, ForeignKey, Integer, String
from sqlalchemy.orm import Mapped, mapped_column

from app.db.sessao import Base
from app.modelos.comum import ID, ComDatas, agora, novo_id
from app.modelos.tipos import DataHoraUTC

PERFIS = {
    "administrador": "Administrador",
    "administrativo": "Administrativo",
}


class Usuario(ComDatas, Base):
    """Pessoa que usa o sistema. Usuários não são excluídos, apenas desativados
    (o nome deles continua no histórico dos documentos)."""

    __tablename__ = "usuarios"

    id: Mapped[str] = mapped_column(ID, primary_key=True, default=lambda: novo_id("usr"))
    nome: Mapped[str] = mapped_column(String(120))
    email: Mapped[str] = mapped_column(String(160), unique=True)  # sempre em minúsculas
    cargo: Mapped[str | None] = mapped_column(String(80))
    perfil: Mapped[str] = mapped_column(String(20))
    senha_hash: Mapped[str] = mapped_column(String(200))
    ativo: Mapped[bool] = mapped_column(Boolean, default=True)
    # Senha definida por outra pessoa (cadastro ou redefinição): pedir troca no próximo acesso.
    deve_trocar_senha: Mapped[bool] = mapped_column(Boolean, default=False)
    tentativas_falhas: Mapped[int] = mapped_column(Integer, default=0)
    bloqueado_ate: Mapped[datetime | None] = mapped_column(DataHoraUTC)
    ultimo_acesso_em: Mapped[datetime | None] = mapped_column(DataHoraUTC)

    @property
    def administrador(self) -> bool:
        return self.perfil == "administrador"


class RedefinicaoSenha(Base):
    """Pedido de "Esqueci a senha": link de uso único, com validade curta.
    Como na sessão, o banco guarda só o hash do token enviado por e-mail."""

    __tablename__ = "redefinicoes_senha"

    token_hash: Mapped[str] = mapped_column(String(64), primary_key=True)
    usuario_id: Mapped[str] = mapped_column(ForeignKey("usuarios.id"), index=True)
    criada_em: Mapped[datetime] = mapped_column(DataHoraUTC, default=agora)
    expira_em: Mapped[datetime] = mapped_column(DataHoraUTC)
    usada_em: Mapped[datetime | None] = mapped_column(DataHoraUTC)


class SessaoUsuario(Base):
    """Sessão aberta no login. Guarda só o hash do token; sair do sistema apaga a sessão."""

    __tablename__ = "sessoes"

    token_hash: Mapped[str] = mapped_column(String(64), primary_key=True)
    usuario_id: Mapped[str] = mapped_column(ForeignKey("usuarios.id"), index=True)
    criada_em: Mapped[datetime] = mapped_column(DataHoraUTC, default=agora)
    expira_em: Mapped[datetime] = mapped_column(DataHoraUTC)
