"""Documentos demonstrativos: ~6 meses de notas, com o mesmo perfil de ``src/mocks/documentos.js``.

Usa um gerador pseudoaleatório com semente fixa: a mesma data gera sempre o mesmo
conjunto (útil para apresentações). Os documentos não têm arquivo físico, então
aparecem com ``arquivoDisponivel: false`` e ficam fora dos ZIPs.

Fornecedores e filiais são os demonstrativos; nenhum CNPJ é inventado.
"""

import random
from calendar import monthrange
from dataclasses import dataclass
from datetime import UTC, datetime, timedelta
from zoneinfo import ZoneInfo

from app.modelos import Documento, Evento
from app.regras.documentos import RESPONSAVEL_SISTEMA
from app.regras.nomenclatura import DadosNome, gerar_nome, montar_pasta_destino

USUARIO_DEMO = "Mariana Costa"

# Notas recebidas nos 5 meses anteriores completos (do mais antigo ao mais recente).
VOLUME_MESES_ANTERIORES = (34, 41, 38, 47, 52)
# Volume projetado para o mês atual completo; é proporcional ao dia de hoje.
VOLUME_MES_ATUAL = 56
# Notas recebidas há até N dias ainda podem estar em andamento; as mais antigas já foram processadas.
DIAS_EM_ANDAMENTO = 14


@dataclass(frozen=True)
class Perfil:
    fornecedor: str
    departamento: str
    chance_contrato: float
    peso: int


PERFIS = (
    Perfil("FRAPORT", "OPE", 0.2, 22),
    Perfil("ENEL", "ADM", 0.9, 14),
    Perfil("MANUTPREDIAL", "OPE", 0.5, 16),
    Perfil("LIMPEZACONS", "OPE", 0.7, 12),
    Perfil("PAPELARIA", "ADM", 0.0, 11),
    Perfil("TELECOM", "TI", 0.8, 9),
    Perfil("SOFTWARE", "TI", 0.6, 8),
)
PESO_FILIAL = {"SSA": 26, "REC": 22, "SEDE": 20, "MAO": 16, "HQ2": 16}
STATUS_RECENTES = {"processado": 45, "pendente": 24, "em_conferencia": 19, "inconsistente": 12}
INCONSISTENCIAS = (
    ("Número da ordem de compra não informado", True),
    ("CNPJ do destinatário não corresponde à filial", False),
    ("Data de vencimento ilegível no documento", False),
)


def _ponderado(rand: random.Random, pesos: dict) -> object:
    return rand.choices(list(pesos), weights=list(pesos.values()))[0]


def _digitos(rand: random.Random, quantidade: int) -> str:
    return str(rand.randint(10 ** (quantidade - 1), 10**quantidade - 1))


def _horario_comercial(rand: random.Random, inicio: datetime, fim: datetime, agora: datetime) -> datetime:
    base = inicio + (fim - inicio) * rand.random()
    momento = base.replace(hour=rand.randint(8, 17), minute=rand.randint(0, 59), second=0, microsecond=0)
    return agora - timedelta(minutes=rand.randint(5, 240)) if momento > agora else momento


def _gerar_documento(rand: random.Random, inicio: datetime, fim: datetime, agora: datetime) -> dict:
    perfil = _ponderado(rand, {p: p.peso for p in PERFIS})
    filial = _ponderado(rand, PESO_FILIAL)
    recebido = _horario_comercial(rand, inicio, fim, agora)

    recente = (agora.date() - recebido.date()).days <= DIAS_EM_ANDAMENTO
    if recente:
        status = _ponderado(rand, STATUS_RECENTES)
    else:
        status = "inconsistente" if rand.random() < 0.015 else "processado"

    emissao = recebido.date() - timedelta(days=rand.randint(0, 3))
    vencimento = emissao + timedelta(days=rand.choice((10, 15, 20, 28, 30, 45)))
    tipo_referencia = "CTT" if rand.random() < perfil.chance_contrato else "OC"
    numero_referencia = _digitos(rand, 6 if tipo_referencia == "OC" else 5)
    extensao = "pdf" if rand.random() < 0.8 else "xml"
    numero_nf = _digitos(rand, 6)
    inconsistencia = rand.choice(INCONSISTENCIAS) if status == "inconsistente" else None
    if inconsistencia and inconsistencia[1]:
        numero_referencia = None
    pagamento = "BB" if rand.random() < 0.65 else "DB"

    processado = status == "processado"
    processado_em = min(recebido + timedelta(minutes=rand.randint(20, 60 * 30)), agora) if processado else None
    tamanho = rand.randint(90_000, 1_400_000) if extensao == "pdf" else rand.randint(8_000, 40_000)

    dados = DadosNome(
        filial=filial,
        numero_nf=numero_nf,
        fornecedor=perfil.fornecedor,
        departamento=perfil.departamento,
        tipo_referencia=tipo_referencia,
        numero_referencia=numero_referencia,
        pagamento=pagamento,
        vencimento=vencimento,
        extensao=extensao,
    )
    return {
        "numero_nf": numero_nf,
        "fornecedor": perfil.fornecedor,
        "filial": filial,
        "departamento": perfil.departamento,
        "tipo_referencia": tipo_referencia,
        "numero_referencia": numero_referencia,
        "pagamento": pagamento,
        "data_emissao": emissao,
        "vencimento": vencimento,
        "arquivo_nome_original": f"NF_{numero_nf}.{extensao}",
        "arquivo_extensao": extensao,
        "arquivo_tamanho": tamanho,
        "nome_final": gerar_nome(dados) if processado else None,
        "versao_nomenclatura": 1 if processado else None,
        "pasta_destino": montar_pasta_destino(perfil.departamento, filial),
        "status": status,
        "observacao": inconsistencia[0] if inconsistencia else None,
        "recebido_em": recebido,
        "processado_em": processado_em,
        "responsavel": USUARIO_DEMO if processado else None,
    }


def gerar_documentos_demo(agora: datetime, fuso: ZoneInfo) -> list[Documento]:
    rand = random.Random(20261121)
    local = agora.astimezone(fuso)
    gerados: list[dict] = []
    for meses_atras in range(5, -1, -1):
        ano, mes = local.year, local.month - meses_atras
        while mes < 1:
            ano, mes = ano - 1, mes + 12
        inicio = datetime(ano, mes, 1, tzinfo=fuso)
        dias_no_mes = monthrange(ano, mes)[1]
        fim = local if meses_atras == 0 else datetime(ano, mes, dias_no_mes, 23, 59, tzinfo=fuso)
        if meses_atras == 0:
            quantidade = max(6, round(VOLUME_MES_ATUAL * local.day / dias_no_mes))
        else:
            quantidade = VOLUME_MESES_ANTERIORES[5 - meses_atras]
        gerados += [_gerar_documento(rand, inicio, fim, local) for _ in range(quantidade)]

    # Números de NF únicos por fornecedor (regra do sistema): repetidos ganham outro número.
    usados: set[tuple[str, str]] = set()
    for dados in gerados:
        while (dados["numero_nf"], dados["fornecedor"]) in usados:
            dados["numero_nf"] = _digitos(rand, 6)
        usados.add((dados["numero_nf"], dados["fornecedor"]))

    gerados.sort(key=lambda d: d["recebido_em"], reverse=True)
    total = len(gerados)
    return [
        Documento(
            id=f"doc-{total - i:04d}",
            **{**d, "recebido_em": d["recebido_em"].astimezone(UTC)},
            campos_lidos=0,
            campos_sugeridos=0,
        )
        for i, d in enumerate(gerados)
    ]


def _evento(documento: Documento, sufixo: str, ocorrido_em: datetime, **dados) -> Evento:
    return Evento(
        id=f"evt-{documento.id}-{sufixo}",
        documento_id=documento.id,
        ocorrido_em=ocorrido_em,
        numero_nf=documento.numero_nf,
        nome_documento=documento.nome_final or documento.arquivo_nome_original,
        filial=documento.filial,
        departamento=documento.departamento,
        fornecedor=documento.fornecedor,
        **dados,
    )


def eventos_dos_documentos_demo(documentos: list[Documento], agora: datetime) -> list[Evento]:
    """Histórico coerente com o status de cada documento (igual a ``eventosDoDocumento`` do frontend)."""
    eventos = []
    for doc in documentos:
        responsavel = doc.responsavel or USUARIO_DEMO

        def depois(minutos: int, doc=doc) -> datetime:
            return min(doc.recebido_em + timedelta(minutes=minutos), agora)

        eventos.append(
            _evento(
                doc,
                "recebimento",
                doc.recebido_em,
                operacao="recebimento",
                resultado="sucesso",
                detalhe=f"Arquivo {doc.arquivo_nome_original} recebido",
                responsavel=responsavel,
            )
        )
        if doc.status == "inconsistente":
            eventos.append(
                _evento(
                    doc,
                    "validacao",
                    depois(2),
                    operacao="validacao",
                    resultado="falha",
                    detalhe=doc.observacao or "Dados inconsistentes",
                    responsavel=RESPONSAVEL_SISTEMA,
                )
            )
        if doc.status == "em_conferencia":
            atraso = 10 + int(doc.numero_nf[-3:]) % 81
            eventos.append(
                _evento(
                    doc,
                    "envio_conferencia",
                    depois(atraso),
                    operacao="envio_conferencia",
                    resultado="pendente",
                    detalhe="Aguardando conferência dos dados da nota",
                    responsavel=responsavel,
                )
            )
        if doc.status == "processado" and doc.processado_em:
            eventos.append(
                _evento(
                    doc,
                    "classificacao",
                    doc.processado_em + timedelta(milliseconds=2),
                    operacao="classificacao",
                    resultado="sucesso",
                    detalhe=f"Classificado em {doc.pasta_destino}",
                    responsavel=responsavel,
                )
            )
    return eventos
