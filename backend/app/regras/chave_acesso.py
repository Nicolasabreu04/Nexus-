"""Chave de acesso da NF-e (44 posições), igual a ``src/utils/leitura/chaveAcesso.js``.

    cUF(2) AAMM(4) CNPJ(14) modelo(2) série(3) número(9) tpEmis(1) código(8) DV(1)

O CNPJ pode ser alfanumérico (a partir de julho/2026); por isso cada caractere
vale (código ASCII − 48) no cálculo do dígito verificador, como no CNPJ.
"""

import re

from app.regras.cnpj import validar_cnpj

_FORMATO = re.compile(r"\d{6}[0-9A-Z]{12}\d{2}\d{2}\d{3}\d{9}\d\d{8}\d")
_MODELOS = {"55", "57", "65", "66", "67"}
_UFS = {11, 12, 13, 14, 15, 16, 17, 21, 22, 23, 24, 25, 26, 27, 28, 29, 31, 32, 33, 35, 41, 42, 43, 50, 51, 52, 53}


def _digito(base: str) -> int:
    soma, peso = 0, 2
    for caractere in reversed(base):
        soma += (ord(caractere) - 48) * peso
        peso = 2 if peso == 9 else peso + 1
    resto = soma % 11
    return 0 if resto < 2 else 11 - resto


def validar_chave_acesso(chave: str | None) -> bool:
    chave = chave or ""
    if not _FORMATO.fullmatch(chave):
        return False
    if int(chave[:2]) not in _UFS or not 1 <= int(chave[4:6]) <= 12:
        return False
    if chave[20:22] not in _MODELOS or not validar_cnpj(chave[6:20]):
        return False
    return _digito(chave[:43]) == int(chave[43])


def normalizar_chave_acesso(valor: str | None) -> str:
    """Remove espaços e pontos ('3526 1111 …' → '35261111…') e passa para maiúsculas."""
    return re.sub(r"[\s.]", "", valor or "").upper()


def decompor_chave_acesso(chave: str) -> dict[str, str]:
    """Informações embutidas na chave (já validada)."""
    return {
        "cnpj_emitente": chave[6:20],
        "modelo": chave[20:22],
        "serie": str(int(chave[22:25])),
        "numero_nf": str(int(chave[25:34])),
    }


def encontrar_chave_acesso(texto: str | None) -> str | None:
    """Procura uma chave válida em texto livre (ex.: texto extraído do DANFE)."""
    compacto = normalizar_chave_acesso(texto)
    for i in range(len(compacto) - 43):
        if compacto[i : i + 6].isdigit() and validar_chave_acesso(candidata := compacto[i : i + 44]):
            return candidata
    return None
