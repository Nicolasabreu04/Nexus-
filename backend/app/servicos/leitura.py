"""Leitura automática no servidor: arquivo → sugestão de preenchimento.

1. Lê o XML (dados exatos) ou o texto do PDF (dados aproximados).
2. Identifica o fornecedor pelo CNPJ do emitente (ou pelo nome) e a filial pelo
   CNPJ do destinatário, usando os cadastros.
3. Completa o que a nota não traz (departamento, filial, pagamento…) com o
   histórico do mesmo fornecedor — regras simples e explicáveis.
4. Avisa se a nota já foi registrada, ANTES do registro.

Nada é gravado aqui: o resultado volta para a tela, o usuário confere e só então
registra (``POST /api/documentos`` ou ``POST /api/lotes``).
"""

from collections import Counter

from pydantic.alias_generators import to_camel
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.erros import ErroDeNegocio, RespostaErro
from app.esquemas.documentos import LeituraAutomatica
from app.esquemas.leitura import (
    BaseHistorico,
    CamposSugeridos,
    Duplicidade,
    FilialIdentificada,
    FornecedorIdentificado,
    ItemLeitura,
    LeituraSaida,
)
from app.esquemas.nomenclatura import DadosNomeEntrada
from app.modelos import Documento, Filial, Fornecedor
from app.regras.leitura import ResultadoLeitura
from app.regras.leitura.pdf import ler_pdf
from app.regras.leitura.xml import ler_xml
from app.regras.nomenclatura import normalizar_segmento, padronizar_fornecedor
from app.servicos.arquivos import ArquivoRecebido, validar_arquivo
from app.servicos.nomenclatura import gerar_previa
from app.servicos.ocr import extrair_texto_ocr

# Quantas notas recentes precisam ter ido para a mesma filial para ela ser sugerida.
JANELA_FILIAL = 5


# ---------- Cadastros ----------


def _fornecedor_por_cnpj(sessao: Session, cnpj: str | None) -> Fornecedor | None:
    return sessao.scalar(select(Fornecedor).where(Fornecedor.cnpj == cnpj)) if cnpj else None


def _fornecedor_por_nome(sessao: Session, nomes: list[str]) -> Fornecedor | None:
    """Nome exato ou que comece pelo nome padronizado ('FRAPORT BRASIL S.A.' → FRAPORT). Só ativos."""
    ativos = sessao.scalars(select(Fornecedor).where(Fornecedor.ativo.is_(True))).all()
    for nome in nomes:
        normalizado = normalizar_segmento(nome)
        for fornecedor in ativos:
            if normalizar_segmento(fornecedor.nome) == normalizado or normalizado.startswith(
                fornecedor.nome_padronizado
            ):
                return fornecedor
    return None


def _filial_por_cnpj(sessao: Session, cnpj: str | None) -> Filial | None:
    return sessao.scalar(select(Filial).where(Filial.cnpj == cnpj)) if cnpj else None


# ---------- Histórico ----------


def sugerir_pelo_historico(sessao: Session, nome_padronizado: str) -> tuple[dict, BaseHistorico] | None:
    """Mesmas regras de ``src/utils/leitura/historico.js``:

    - departamento: o mais frequente entre as notas do fornecedor;
    - pagamento: o da nota mais recente;
    - filial: sugerida apenas se as últimas notas foram todas para a mesma filial.

    A referência (OC/contrato) NÃO é sugerida aqui: vem só do contrato cadastrado no fornecedor.
    """
    if not nome_padronizado:
        return None
    anteriores = sessao.scalars(
        select(Documento)
        .where(Documento.fornecedor == nome_padronizado, Documento.nome_final.is_not(None))
        .order_by(Documento.recebido_em.desc())
    ).all()
    if not anteriores:
        return None

    ultimo = anteriores[0]
    recentes = anteriores[:JANELA_FILIAL]
    filial_unica = len(recentes) >= 2 and all(d.filial == ultimo.filial for d in recentes)
    departamento = Counter(d.departamento for d in anteriores).most_common(1)[0][0]
    sugestoes = {
        "filial": ultimo.filial if filial_unica else None,
        "departamento": departamento,
        "pagamento": ultimo.pagamento,
    }
    base = BaseHistorico(numero_nf=ultimo.numero_nf, recebido_em=ultimo.recebido_em, total=len(anteriores))
    return sugestoes, base


# ---------- Duplicidade ----------


def _duplicidade(
    sessao: Session, chave: str | None, numero_nf: str | None, fornecedor: str, sha256: str
) -> Duplicidade | None:
    if chave and (doc := sessao.scalar(select(Documento).where(Documento.chave_acesso == chave))):
        return Duplicidade(
            mensagem=f"Esta nota já está registrada ({doc.nome_final or doc.arquivo_nome_original}).",
            campo="chaveAcesso",
            documento_id=doc.id,
        )
    if (
        numero_nf
        and fornecedor
        and (
            doc := sessao.scalar(
                select(Documento).where(Documento.numero_nf == numero_nf, Documento.fornecedor == fornecedor)
            )
        )
    ):
        return Duplicidade(
            mensagem=f"A NF {numero_nf} de {fornecedor} já está registrada.", campo="numeroNf", documento_id=doc.id
        )
    if doc := sessao.scalar(select(Documento).where(Documento.arquivo_sha256 == sha256)):
        return Duplicidade(
            mensagem=f"Este arquivo já foi enviado antes (NF {doc.numero_nf} de {doc.fornecedor}).",
            campo="arquivo",
            documento_id=doc.id,
        )
    return None


# ---------- Leitura ----------


def _ler_arquivo(arquivo: ArquivoRecebido) -> ResultadoLeitura:
    if arquivo.extensao == "xml":
        return ler_xml(arquivo.conteudo)
    return ler_pdf(arquivo.conteudo, ocr=extrair_texto_ocr)


def ler_documento(sessao: Session, arquivo: ArquivoRecebido) -> LeituraSaida:
    validar_arquivo(arquivo)
    resultado = _ler_arquivo(arquivo)
    # A referência impressa na nota é descartada: ela vem só do contrato cadastrado (decisão da empresa).
    campos = CamposSugeridos(**{**vars(resultado.campos), "tipo_referencia": None, "numero_referencia": None})

    # Fornecedor: primeiro pelo CNPJ do emitente; senão, pelos nomes lidos.
    fornecedor = _fornecedor_por_cnpj(sessao, campos.cnpj_emitente)
    identificado_por = "cnpj"
    if fornecedor is None:
        fornecedor, identificado_por = _fornecedor_por_nome(sessao, resultado.nomes_fornecedor), "nome"
    if fornecedor:
        campos.fornecedor = fornecedor.nome
    filial = _filial_por_cnpj(sessao, campos.cnpj_destinatario)
    if filial:
        campos.filial = filial.sigla

    origens = {to_camel(campo): "documento" for campo, valor in campos.model_dump().items() if valor}

    # Fornecedor com contrato cadastrado: CTT + número. Sem contrato, a referência fica em branco.
    if fornecedor and fornecedor.numero_contrato:
        campos.tipo_referencia, campos.numero_referencia = "CTT", fornecedor.numero_contrato
        origens["tipoReferencia"] = origens["numeroReferencia"] = "cadastro"

    # O que a nota não traz vem do histórico do mesmo fornecedor.
    cadastrados = [(n, p) for n, p in sessao.execute(select(Fornecedor.nome, Fornecedor.nome_padronizado))]
    padronizado, _ = padronizar_fornecedor(campos.fornecedor or "", cadastrados)
    historico = sugerir_pelo_historico(sessao, padronizado)
    if historico:
        sugestoes, _ = historico
        for campo, valor in sugestoes.items():
            if not valor or getattr(campos, campo):
                continue
            setattr(campos, campo, valor)
            origens[to_camel(campo)] = "historico"

    lidos = sum(origem == "documento" for origem in origens.values())
    sugeridos = sum(origem != "documento" for origem in origens.values())  # cadastro ou histórico
    previa = gerar_previa(
        sessao,
        DadosNomeEntrada(
            filial=campos.filial,
            numero_nf=campos.numero_nf,
            fornecedor=padronizado or None,
            departamento=campos.departamento,
            tipo_referencia=campos.tipo_referencia,
            numero_referencia=campos.numero_referencia,
            pagamento=campos.pagamento,
            vencimento=campos.vencimento,
            extensao=arquivo.extensao,
        ),
    )
    return LeituraSaida(
        arquivo=arquivo.nome,
        origem=arquivo.extensao,
        tipo_documento=resultado.tipo_documento,
        lido_por_ocr=resultado.lido_por_ocr,
        chave_acesso=resultado.chave_acesso,
        campos=campos,
        origens=origens,
        leitura_automatica=LeituraAutomatica(campos_lidos=lidos, campos_sugeridos=sugeridos) if origens else None,
        fornecedor_identificado=(
            FornecedorIdentificado(
                id=fornecedor.id,
                nome=fornecedor.nome,
                nome_padronizado=fornecedor.nome_padronizado,
                por=identificado_por,
            )
            if fornecedor
            else None
        ),
        filial_identificada=FilialIdentificada(id=filial.id, sigla=filial.sigla, nome=filial.nome) if filial else None,
        base_historico=historico[1] if historico else None,
        duplicidade=_duplicidade(sessao, resultado.chave_acesso, campos.numero_nf, padronizado, arquivo.sha256),
        previa=previa,
        avisos=resultado.avisos,
    )


def ler_lote(sessao: Session, arquivos: list[ArquivoRecebido], limite: int) -> list[ItemLeitura]:
    """Lê vários arquivos. Também aponta notas repetidas DENTRO do próprio lote."""
    if not arquivos:
        raise ErroDeNegocio("Envie ao menos um arquivo.", campo="arquivos")
    if len(arquivos) > limite:
        raise ErroDeNegocio(f"Envie no máximo {limite} arquivos por lote.", campo="arquivos")

    itens: list[ItemLeitura] = []
    vistos: dict[str, str] = {}  # identificação da nota → nome do arquivo onde apareceu primeiro
    for indice, arquivo in enumerate(arquivos):
        try:
            leitura = ler_documento(sessao, arquivo)
        except ErroDeNegocio as erro:
            itens.append(
                ItemLeitura(
                    indice=indice,
                    arquivo=arquivo.nome,
                    sucesso=False,
                    erro=RespostaErro(mensagem=erro.mensagem, campo=erro.campo),
                )
            )
            continue

        identificacoes = [f"arquivo:{arquivo.sha256}"]
        if leitura.chave_acesso:
            identificacoes.append(f"chave:{leitura.chave_acesso}")
        if leitura.campos.numero_nf and leitura.previa:
            fornecedor = next((p.valor for p in leitura.previa.partes if p.chave == "fornecedor"), None)
            if fornecedor:
                identificacoes.append(f"nf:{leitura.campos.numero_nf}:{fornecedor}")
        repetido = next((vistos[i] for i in identificacoes if i in vistos), None)
        if repetido and leitura.duplicidade is None:
            leitura.duplicidade = Duplicidade(
                mensagem=f"Mesma nota do arquivo {repetido}, neste lote.", campo="arquivo"
            )
        for identificacao in identificacoes:
            vistos.setdefault(identificacao, arquivo.nome)
        itens.append(ItemLeitura(indice=indice, arquivo=arquivo.nome, sucesso=True, leitura=leitura))
    return itens
