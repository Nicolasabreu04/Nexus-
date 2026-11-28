"""Resultado da leitura automática (sugestão de preenchimento, sempre conferida pelo usuário)."""

from datetime import date, datetime
from typing import Literal

from app.core.erros import RespostaErro
from app.esquemas.comum import ModeloApi
from app.esquemas.documentos import LeituraAutomatica
from app.esquemas.nomenclatura import PreviaSaida

OrigemCampo = Literal["documento", "cadastro", "historico"]


class CamposSugeridos(ModeloApi):
    """Mesmos campos do formulário da Nova Nota Fiscal. Datas em ISO; CNPJs sem máscara."""

    cnpj_emitente: str | None = None
    numero_nf: str | None = None
    fornecedor: str | None = None
    data_emissao: date | None = None
    cnpj_destinatario: str | None = None
    filial: str | None = None
    departamento: str | None = None
    tipo_referencia: str | None = None
    numero_referencia: str | None = None
    pagamento: str | None = None
    vencimento: date | None = None


class FornecedorIdentificado(ModeloApi):
    id: str
    nome: str
    nome_padronizado: str
    por: Literal["cnpj", "nome"]


class FilialIdentificada(ModeloApi):
    id: str
    sigla: str
    nome: str


class BaseHistorico(ModeloApi):
    """De onde vieram as sugestões: a nota mais recente do mesmo fornecedor."""

    numero_nf: str
    recebido_em: datetime
    total: int


class Duplicidade(ModeloApi):
    mensagem: str
    campo: str
    documento_id: str | None = None


class LeituraSaida(ModeloApi):
    arquivo: str
    origem: Literal["xml", "pdf"]
    tipo_documento: str | None
    lido_por_ocr: bool = False  # PDF digitalizado: texto reconhecido na imagem (confira com atenção)
    chave_acesso: str | None
    campos: CamposSugeridos
    origens: dict[str, OrigemCampo]  # campo (camelCase) → de onde veio o valor
    leitura_automatica: LeituraAutomatica | None  # pronto para enviar no registro
    fornecedor_identificado: FornecedorIdentificado | None
    filial_identificada: FilialIdentificada | None
    base_historico: BaseHistorico | None
    duplicidade: Duplicidade | None  # a nota já está registrada (ou repetida no mesmo lote)
    previa: PreviaSaida  # nome que o arquivo terá com o layout vigente
    avisos: list[str]


class ItemLeitura(ModeloApi):
    indice: int
    arquivo: str
    sucesso: bool
    leitura: LeituraSaida | None = None
    erro: RespostaErro | None = None
