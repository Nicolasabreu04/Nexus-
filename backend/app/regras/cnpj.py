"""CNPJ numérico e alfanumérico (Receita Federal, a partir de julho/2026).

Mesma regra de ``src/utils/validators.js`` do frontend:
- as 12 primeiras posições podem ter letras; os 2 dígitos verificadores são numéricos;
- cada caractere vale (código ASCII − 48): '0'..'9' → 0..9, 'A' → 17, 'B' → 18…
"""

import re

_PESOS_1 = (5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2)
_PESOS_2 = (6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2)


def normalizar_cnpj(valor: str | None) -> str:
    """Remove máscara e espaços, passa para maiúsculas e limita a 14 caracteres."""
    return re.sub(r"[^A-Za-z0-9]", "", valor or "").upper()[:14]


def _digito(base: str) -> int:
    pesos = _PESOS_1 if len(base) == 12 else _PESOS_2
    resto = sum((ord(c) - 48) * p for c, p in zip(base, pesos, strict=True)) % 11
    return 0 if resto < 2 else 11 - resto


def validar_cnpj(valor: str | None) -> bool:
    cnpj = normalizar_cnpj(valor)
    if not re.fullmatch(r"[A-Z0-9]{12}\d{2}", cnpj) or re.fullmatch(r"(\d)\1{13}", cnpj):
        return False
    base = cnpj[:12]
    primeiro = _digito(base)
    segundo = _digito(base + str(primeiro))
    return cnpj[12:] == f"{primeiro}{segundo}"


def mascarar_cnpj(cnpj: str) -> str:
    c = normalizar_cnpj(cnpj)
    return f"{c[:2]}.{c[2:5]}.{c[5:8]}/{c[8:12]}-{c[12:]}" if len(c) == 14 else c
