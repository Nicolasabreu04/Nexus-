"""Senhas e tokens de acesso — só com a biblioteca padrão do Python.

Senha: guardada com **scrypt** (função de derivação feita para ser lenta e cara em
memória, o que torna inviável testar milhões de senhas). Cada senha tem um "sal"
aleatório próprio: duas pessoas com a mesma senha têm hashes diferentes.

Token de acesso: 256 bits aleatórios (``secrets``). O banco guarda só o SHA-256 do
token — quem ler o banco não consegue usá-lo para entrar no sistema.
"""

import base64
import hashlib
import hmac
import re
import secrets

from app.core.erros import ErroDeNegocio

# Custo do scrypt (n=2^14, r=8, p=1 ≈ 16 MB de memória por verificação): padrão recomendado para logins.
_N, _R, _P = 2**14, 8, 1
_TAMANHO = 32


def _b64(dados: bytes) -> str:
    return base64.b64encode(dados).decode("ascii")


def gerar_hash_senha(senha: str) -> str:
    """'scrypt$16384$8$1$<sal>$<hash>' — os parâmetros ficam junto para permitir aumentar o custo no futuro."""
    sal = secrets.token_bytes(16)
    derivado = hashlib.scrypt(senha.encode(), salt=sal, n=_N, r=_R, p=_P, dklen=_TAMANHO)
    return f"scrypt${_N}${_R}${_P}${_b64(sal)}${_b64(derivado)}"


def verificar_senha(senha: str, guardado: str) -> bool:
    try:
        algoritmo, n, r, p, sal, esperado = guardado.split("$")
        if algoritmo != "scrypt":
            return False
        derivado = hashlib.scrypt(
            senha.encode(), salt=base64.b64decode(sal), n=int(n), r=int(r), p=int(p), dklen=_TAMANHO
        )
    except (ValueError, TypeError):
        return False
    # Comparação em tempo constante: não revela, pelo tempo de resposta, quantos bytes acertou.
    return hmac.compare_digest(derivado, base64.b64decode(esperado))


def validar_forca_senha(senha: str, campo: str = "senha") -> None:
    if len(senha) < 8:
        raise ErroDeNegocio("A senha precisa ter ao menos 8 caracteres.", campo=campo)
    if len(senha) > 128:
        raise ErroDeNegocio("Use no máximo 128 caracteres.", campo=campo)
    if not re.search(r"[A-Za-z]", senha) or not re.search(r"\d", senha):
        raise ErroDeNegocio("A senha precisa ter letras e números.", campo=campo)


def gerar_token() -> str:
    return secrets.token_urlsafe(32)


def hash_token(token: str) -> str:
    return hashlib.sha256(token.encode()).hexdigest()


# Hash de uma senha qualquer: usado quando o e-mail não existe, para o login levar o mesmo
# tempo e não revelar quais e-mails estão cadastrados.
HASH_FICTICIO = gerar_hash_senha(secrets.token_urlsafe(16))
