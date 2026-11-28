"""Formatos de documentos, histórico e lotes.

As regras de entrada espelham ``src/schemas/notaFiscalSchema.js`` (Nova Nota Fiscal)
e ``classificacaoSchema.js`` (conferência), com as mesmas mensagens. A diferença:
na API as datas chegam no formato ISO (AAAA-MM-DD), não DD/MM/AAAA.
"""

import re
from datetime import date, datetime
from typing import Annotated, Literal

from pydantic import AfterValidator

from app.core.config import obter_configuracoes
from app.core.erros import RespostaErro
from app.esquemas.comum import ModeloApi, erro_validacao
from app.regras.chave_acesso import normalizar_chave_acesso, validar_chave_acesso
from app.regras.cnpj import normalizar_cnpj, validar_cnpj
from app.regras.dominio import DEPARTAMENTOS, FORMAS_PAGAMENTO, TIPOS_REFERENCIA
from app.regras.nomenclatura import normalizar_segmento

# ---------- Validadores ----------


def _opcao(opcoes: dict[str, str], mensagem: str):
    def validar(valor: str) -> str:
        valor = valor.strip().upper()
        if valor not in opcoes:
            raise erro_validacao(mensagem)
        return valor

    return Annotated[str, AfterValidator(validar)]


def _numero(mensagem_vazio: str, padrao: str, mensagem_invalido: str):
    def validar(valor: str) -> str:
        valor = valor.strip()
        if not valor:
            raise erro_validacao(mensagem_vazio)
        if not re.fullmatch(padrao, valor):
            raise erro_validacao(mensagem_invalido)
        return valor

    return Annotated[str, AfterValidator(validar)]


def _cnpj_obrigatorio(valor: str) -> str:
    if not valor.strip():
        raise erro_validacao("Informe o CNPJ do emitente.")
    if not validar_cnpj(valor):
        raise erro_validacao("CNPJ inválido. Confira os dígitos.")
    return normalizar_cnpj(valor)


def _cnpj_opcional(valor: str | None) -> str | None:
    if not valor or not valor.strip():
        return None
    if not validar_cnpj(valor):
        raise erro_validacao("CNPJ inválido. Confira os dígitos.")
    return normalizar_cnpj(valor)


def _fornecedor(valor: str) -> str:
    if not valor.strip():
        raise erro_validacao("Informe o nome do fornecedor.")
    if len(normalizar_segmento(valor)) < 2:
        raise erro_validacao("O nome precisa ter ao menos 2 letras ou números.")
    return valor.strip()


def _filial(valor: str) -> str:
    if not valor.strip():
        raise erro_validacao("Selecione a filial de destino.")
    return valor.strip().upper()


def _emissao(valor: date) -> date:
    if valor > datetime.now(obter_configuracoes().fuso).date():
        raise erro_validacao("A emissão não pode ser uma data futura.")
    return valor


def _chave(valor: str | None) -> str | None:
    chave = normalizar_chave_acesso(valor)
    if not chave:
        return None
    if not validar_chave_acesso(chave):
        raise erro_validacao("Chave de acesso inválida. Confira os 44 dígitos.")
    return chave


Departamento = _opcao(DEPARTAMENTOS, "Selecione o departamento responsável.")
TipoReferencia = _opcao(TIPOS_REFERENCIA, "Selecione o tipo de referência.")
Pagamento = _opcao(FORMAS_PAGAMENTO, "Selecione a forma de pagamento.")
NumeroReferencia = _numero("Informe o número da referência.", r"\d{1,12}", "Use apenas números.")
Filial = Annotated[str, AfterValidator(_filial)]


# ---------- Entrada ----------


class LeituraAutomatica(ModeloApi):
    campos_lidos: int = 0
    campos_sugeridos: int = 0


class NotaEntrada(ModeloApi):
    """Dados de uma nota conferida pelo usuário (Nova Nota Fiscal ou item de um lote)."""

    # A — Identificação
    cnpj_emitente: Annotated[str, AfterValidator(_cnpj_obrigatorio)]
    numero_nf: _numero("Informe o número da nota fiscal.", r"\d{1,9}", "Use apenas números (até 9 dígitos).")
    fornecedor: Annotated[str, AfterValidator(_fornecedor)]
    data_emissao: Annotated[date, AfterValidator(_emissao)]
    chave_acesso: Annotated[str | None, AfterValidator(_chave)] = None
    # B — Filial
    cnpj_destinatario: Annotated[str | None, AfterValidator(_cnpj_opcional)] = None
    filial: Filial
    # C a F
    departamento: Departamento
    tipo_referencia: TipoReferencia
    numero_referencia: NumeroReferencia
    pagamento: Pagamento
    vencimento: date
    # Rastreabilidade da leitura automática
    origem_dados: Literal["xml", "pdf", "manual"] = "manual"
    leitura_automatica: LeituraAutomatica | None = None
    # As regras entre campos (vencimento ≥ emissão, chave × número/CNPJ) ficam no serviço,
    # que consegue apontar o campo exato para o formulário.


class ClassificacaoEntrada(ModeloApi):
    """Conferência de um documento já recebido: os campos que geram o nome final."""

    filial: Filial
    departamento: Departamento
    tipo_referencia: TipoReferencia
    numero_referencia: NumeroReferencia
    pagamento: Pagamento
    vencimento: date


def _observacao(valor: str) -> str:
    valor = valor.strip()
    if len(valor) < 5:
        raise erro_validacao("Descreva o problema encontrado (ao menos 5 caracteres).")
    if len(valor) > 200:
        raise erro_validacao("Use no máximo 200 caracteres.")
    return valor


class InconsistenciaEntrada(ModeloApi):
    observacao: Annotated[str, AfterValidator(_observacao)]


class SelecaoDocumentos(ModeloApi):
    ids: list[str]


# ---------- Saída ----------


class ArquivoOriginal(ModeloApi):
    nome: str
    extensao: str
    tamanho: int


class DocumentoSaida(ModeloApi):
    id: str
    numero_nf: str
    fornecedor: str
    cnpj_emitente: str | None
    data_emissao: date | None
    chave_acesso: str | None
    cnpj_destinatario: str | None
    filial: str | None
    departamento: str | None
    tipo_referencia: str | None
    numero_referencia: str | None
    pagamento: str | None
    vencimento: date | None
    origem_dados: str | None
    leitura_automatica: LeituraAutomatica | None
    arquivo_original: ArquivoOriginal
    arquivo_disponivel: bool  # há arquivo físico para baixar (os dados demonstrativos não têm)
    nome_final: str | None
    versao_nomenclatura: int | None
    pasta_destino: str | None
    status: str
    observacao: str | None
    recebido_em: datetime
    processado_em: datetime | None
    responsavel: str | None
    lote_id: str | None


class Pagina[T](ModeloApi):
    itens: list[T]
    total: int
    pagina: int
    por_pagina: int
    total_paginas: int


class EventoSaida(ModeloApi):
    id: str
    ocorrido_em: datetime
    operacao: str
    resultado: str
    detalhe: str
    responsavel: str
    documento_id: str
    numero_nf: str
    nome_documento: str
    filial: str | None
    departamento: str | None
    fornecedor: str


class ResumoHistorico(ModeloApi):
    total: int
    classificacoes: int
    aguardando: int
    inconsistencias: int


class PaginaHistorico(Pagina[EventoSaida]):
    resumo: ResumoHistorico


class Pendencias(ModeloApi):
    total: int
    por_status: dict[str, int]


class ItemLote(ModeloApi):
    indice: int
    arquivo: str
    sucesso: bool
    documento: DocumentoSaida | None = None
    erro: RespostaErro | None = None


class LoteSaida(ModeloApi):
    id: str | None  # None quando nenhuma nota do lote pôde ser registrada
    criado_em: datetime
    criado_por: str
    total_arquivos: int
    total_registrados: int
    itens: list[ItemLote]
