"""Leitura automática de notas fiscais (mesmas regras de ``src/utils/leitura``).

O resultado é só uma SUGESTÃO de preenchimento: o usuário sempre confere.
"""

from dataclasses import dataclass, field
from datetime import date


@dataclass
class CamposLidos:
    cnpj_emitente: str | None = None
    numero_nf: str | None = None
    fornecedor: str | None = None
    data_emissao: date | None = None
    cnpj_destinatario: str | None = None
    tipo_referencia: str | None = None
    numero_referencia: str | None = None
    pagamento: str | None = None
    vencimento: date | None = None


@dataclass
class ResultadoLeitura:
    tipo_documento: str | None = None
    campos: CamposLidos = field(default_factory=CamposLidos)
    nomes_fornecedor: list[str] = field(default_factory=list)
    chave_acesso: str | None = None
    avisos: list[str] = field(default_factory=list)
    lido_por_ocr: bool = False  # PDF digitalizado, lido por reconhecimento de imagem
