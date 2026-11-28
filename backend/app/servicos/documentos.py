"""Documentos fiscais: registro, ciclo de vida e consulta.

Mesmas regras de ``src/services/documentosService.js``, agora com o arquivo de verdade:
a nota é gravada, renomeada pelo layout vigente e guardada em
``DOCUMENTOS/{ÁREA}/{FILIAL}/`` dentro da pasta de armazenamento.

    pendente ──► em_conferencia ──► processado
       │               │                ▲
       └──────►  inconsistente ─────────┘  (após correção)

Cada operação grava um evento no histórico com o responsável.
"""

from datetime import date, timedelta
from typing import Literal

from sqlalchemy import Integer, cast, func, or_, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.armazenamento import Armazenamento, obter_armazenamento
from app.core.config import obter_configuracoes
from app.core.erros import ConflitoDeDados, ErroDeNegocio, NaoEncontrado
from app.esquemas.documentos import (
    ArquivoOriginal,
    ClassificacaoEntrada,
    DocumentoSaida,
    LeituraAutomatica,
    NotaEntrada,
    Pagina,
    Pendencias,
)
from app.modelos import Documento, Filial, Fornecedor
from app.modelos.comum import agora, novo_id
from app.regras.chave_acesso import decompor_chave_acesso
from app.regras.documentos import ORIGENS_DADOS, RESPONSAVEL_SISTEMA, STATUS, STATUS_EM_ABERTO, TRANSICOES
from app.regras.nomenclatura import DadosNome, gerar_nome, montar_pasta_destino, padronizar_fornecedor
from app.regras.periodos import JANELA_VENCIMENTO_DIAS, intervalo_do_periodo
from app.servicos.arquivos import ArquivoRecebido, validar_arquivo
from app.servicos.historico import gravar_evento
from app.servicos.nomenclatura import modelo_vigente
from app.servicos.paginacao import paginar

Ordem = Literal["recentes", "antigos", "vencimento", "numero"]


# ---------- Conversão para a resposta ----------


def documento_saida(documento: Documento, armazenamento: Armazenamento | None = None) -> DocumentoSaida:
    armazenamento = armazenamento or obter_armazenamento()
    leitura = (
        LeituraAutomatica(campos_lidos=documento.campos_lidos, campos_sugeridos=documento.campos_sugeridos)
        if documento.origem_dados in ("xml", "pdf")
        else None
    )
    return DocumentoSaida.model_validate(
        {
            **{
                coluna: getattr(documento, coluna)
                for coluna in DocumentoSaida.model_fields
                if hasattr(documento, coluna)
            },
            "leitura_automatica": leitura,
            "arquivo_original": ArquivoOriginal(
                nome=documento.arquivo_nome_original,
                extensao=documento.arquivo_extensao,
                tamanho=documento.arquivo_tamanho,
            ),
            "arquivo_disponivel": armazenamento.existe(documento.arquivo_caminho),
        }
    )


# ---------- Consultas ----------


def buscar_documento(sessao: Session, documento_id: str) -> Documento:
    documento = sessao.get(Documento, documento_id)
    if documento is None:
        raise NaoEncontrado("Documento não encontrado.")
    return documento


def obter_documento(sessao: Session, documento_id: str) -> DocumentoSaida:
    return documento_saida(buscar_documento(sessao, documento_id))


def listar_documentos(
    sessao: Session,
    *,
    q: str = "",
    filial: str = "",
    departamento: str = "",
    fornecedor: str = "",
    tipo_referencia: str = "",
    pagamento: str = "",
    status: str = "",
    periodo: str = "tudo",
    de: date | None = None,
    ate: date | None = None,
    vencimento: str = "",
    ordem: Ordem = "recentes",
    pagina: int = 1,
    por_pagina: int = 20,
) -> Pagina[DocumentoSaida]:
    """Mesmos filtros e ordenações de ``src/features/documentos/filtrosDocumentos.js``."""
    config = obter_configuracoes()
    condicoes = []
    if termo := q.strip():
        padrao = f"%{termo}%"
        colunas = (Documento.numero_nf, Documento.nome_final, Documento.arquivo_nome_original, Documento.fornecedor)
        condicoes.append(or_(*(coluna.ilike(padrao) for coluna in colunas)))
    for coluna, valor in (
        (Documento.filial, filial),
        (Documento.departamento, departamento),
        (Documento.fornecedor, fornecedor),
        (Documento.tipo_referencia, tipo_referencia),
        (Documento.pagamento, pagamento),
    ):
        if valor:
            condicoes.append(coluna == valor)
    if status:
        condicoes.append(Documento.status.in_(status.split(",")))

    intervalo = intervalo_do_periodo(periodo, de, ate, agora(), config.fuso)
    if intervalo:
        inicio, fim = intervalo
        if inicio:
            condicoes.append(Documento.recebido_em >= inicio)
        if fim:
            condicoes.append(Documento.recebido_em <= fim)

    hoje = agora().astimezone(config.fuso).date()
    if vencimento == "vencido":
        condicoes.append(Documento.vencimento < hoje)
    elif vencimento == "proximo":
        condicoes.append(Documento.vencimento.between(hoje, hoje + timedelta(days=JANELA_VENCIMENTO_DIAS)))
    elif vencimento == "futuro":
        condicoes.append(Documento.vencimento > hoje + timedelta(days=JANELA_VENCIMENTO_DIAS))

    ordenacao = {
        "recentes": (Documento.recebido_em.desc(),),
        "antigos": (Documento.recebido_em.asc(),),
        "vencimento": (Documento.vencimento.is_(None), Documento.vencimento.asc()),
        "numero": (cast(Documento.numero_nf, Integer).asc(),),
    }[ordem]
    consulta = select(Documento).where(*condicoes).order_by(*ordenacao, Documento.id)
    armazenamento = obter_armazenamento()
    return paginar(sessao, consulta, pagina, por_pagina, lambda d: documento_saida(d, armazenamento))


def contar_pendencias(sessao: Session) -> Pendencias:
    """Documentos que exigem ação (contador do menu lateral)."""
    linhas = sessao.execute(
        select(Documento.status, func.count()).where(Documento.status.in_(STATUS_EM_ABERTO)).group_by(Documento.status)
    ).all()
    por_status = {status: 0 for status in STATUS_EM_ABERTO} | dict(linhas)
    return Pendencias(total=sum(por_status.values()), por_status=por_status)


# ---------- Regras comuns ----------


def _filial_ativa(sessao: Session, sigla: str) -> None:
    filial = sessao.scalar(select(Filial).where(Filial.sigla == sigla))
    if filial is None:
        raise ErroDeNegocio(f"A filial {sigla} não está cadastrada.", campo="filial")
    if not filial.ativa:
        raise ErroDeNegocio(f"A filial {sigla} está inativa.", campo="filial")


def _nome_padronizado_do_fornecedor(sessao: Session, nome: str) -> str:
    cadastrados = [(n, p) for n, p in sessao.execute(select(Fornecedor.nome, Fornecedor.nome_padronizado))]
    padronizado, _ = padronizar_fornecedor(nome, cadastrados)
    if len(padronizado) > 20:
        raise ErroDeNegocio(
            "O nome do fornecedor fica longo demais no nome do arquivo (máximo de 20 caracteres). "
            "Cadastre-o em Fornecedores com um nome padronizado mais curto.",
            campo="fornecedor",
        )
    return padronizado


def _conferir_coerencia(nota: NotaEntrada) -> None:
    if nota.vencimento < nota.data_emissao:
        raise ErroDeNegocio("O vencimento não pode ser anterior à emissão.", campo="vencimento")
    if nota.chave_acesso:
        embutido = decompor_chave_acesso(nota.chave_acesso)
        if embutido["numero_nf"] != str(int(nota.numero_nf)):
            raise ErroDeNegocio("O número da NF não confere com a chave de acesso.", campo="numeroNf")
        if embutido["cnpj_emitente"] != nota.cnpj_emitente:
            raise ErroDeNegocio("O CNPJ do emitente não confere com a chave de acesso.", campo="cnpjEmitente")


def _garantir_que_nao_e_duplicada(sessao: Session, nota: NotaEntrada, fornecedor: str, sha256: str) -> None:
    if nota.chave_acesso and sessao.scalar(select(Documento.id).where(Documento.chave_acesso == nota.chave_acesso)):
        raise ConflitoDeDados(
            f"Esta nota (chave de acesso terminada em {nota.chave_acesso[-8:]}) já está registrada.",
            campo="chaveAcesso",
        )
    if sessao.scalar(
        select(Documento.id).where(Documento.numero_nf == nota.numero_nf, Documento.fornecedor == fornecedor)
    ):
        raise ConflitoDeDados(f"A NF {nota.numero_nf} de {fornecedor} já está registrada no sistema.", campo="numeroNf")
    if mesmo_arquivo := sessao.scalar(select(Documento).where(Documento.arquivo_sha256 == sha256)):
        raise ConflitoDeDados(
            f"Este arquivo já foi enviado antes (NF {mesmo_arquivo.numero_nf} de {mesmo_arquivo.fornecedor}).",
            campo="arquivo",
        )


def _exigir_status(documento: Documento, acao: str) -> None:
    if documento.status not in TRANSICOES[acao]:
        raise ErroDeNegocio(
            f'Não é possível {acao}: o documento está "{STATUS.get(documento.status, documento.status)}".'
        )


def _renomear(sessao: Session, documento: Documento) -> None:
    """Gera o nome final com o layout vigente e define a pasta de destino."""
    modelo = modelo_vigente(sessao)
    dados = DadosNome(
        filial=documento.filial,
        numero_nf=documento.numero_nf,
        fornecedor=documento.fornecedor,
        departamento=documento.departamento,
        tipo_referencia=documento.tipo_referencia,
        numero_referencia=documento.numero_referencia,
        pagamento=documento.pagamento,
        vencimento=documento.vencimento,
        extensao=documento.arquivo_extensao,
    )
    documento.nome_final = gerar_nome(dados, modelo.como_layout())
    documento.versao_nomenclatura = modelo.versao
    documento.pasta_destino = montar_pasta_destino(documento.departamento, documento.filial)


def _salvar_ou_desfazer(sessao: Session, armazenamento: Armazenamento, arquivo_gravado: str | None) -> None:
    """Confirma no banco; se falhar, apaga o arquivo gravado para não deixar arquivo órfão."""
    try:
        sessao.commit()
    except IntegrityError as erro:  # outra requisição registrou a mesma nota no mesmo instante
        sessao.rollback()
        armazenamento.remover(arquivo_gravado)
        raise ConflitoDeDados("Esta nota acabou de ser registrada por outra pessoa.") from erro
    except Exception:
        sessao.rollback()
        armazenamento.remover(arquivo_gravado)
        raise


# ---------- Registro ----------


def registrar_documento(
    sessao: Session,
    nota: NotaEntrada,
    arquivo: ArquivoRecebido,
    responsavel: str,
    *,
    lote_id: str | None = None,
    detalhe_recebimento: str | None = None,
) -> Documento:
    """Registra uma nota já conferida: grava o arquivo, renomeia e guarda na pasta de destino."""
    validar_arquivo(arquivo)
    _conferir_coerencia(nota)
    _filial_ativa(sessao, nota.filial)
    fornecedor = _nome_padronizado_do_fornecedor(sessao, nota.fornecedor)
    sha256 = arquivo.sha256
    _garantir_que_nao_e_duplicada(sessao, nota, fornecedor, sha256)

    momento = agora()
    documento = Documento(
        id=novo_id("doc"),
        numero_nf=nota.numero_nf,
        fornecedor=fornecedor,
        cnpj_emitente=nota.cnpj_emitente,
        data_emissao=nota.data_emissao,
        chave_acesso=nota.chave_acesso,
        cnpj_destinatario=nota.cnpj_destinatario,
        filial=nota.filial,
        departamento=nota.departamento,
        tipo_referencia=nota.tipo_referencia,
        numero_referencia=nota.numero_referencia,
        pagamento=nota.pagamento,
        vencimento=nota.vencimento,
        origem_dados=nota.origem_dados,
        campos_lidos=nota.leitura_automatica.campos_lidos if nota.leitura_automatica else 0,
        campos_sugeridos=nota.leitura_automatica.campos_sugeridos if nota.leitura_automatica else 0,
        arquivo_nome_original=arquivo.nome[:255],
        arquivo_extensao=arquivo.extensao,
        arquivo_tamanho=len(arquivo.conteudo),
        arquivo_sha256=sha256,
        status="processado",
        recebido_em=momento,
        processado_em=momento,
        responsavel=responsavel,
        lote_id=lote_id,
    )
    _renomear(sessao, documento)

    armazenamento = obter_armazenamento()
    recebido = armazenamento.salvar(arquivo.conteudo, f"recebidos/{documento.id}.{arquivo.extensao}")
    documento.arquivo_caminho = armazenamento.mover(recebido, documento.pasta_destino, documento.nome_final)
    sessao.add(documento)

    gravar_evento(
        sessao,
        documento,
        operacao="recebimento",
        resultado="sucesso",
        detalhe=detalhe_recebimento or f"Enviado pela tela Nova Nota Fiscal ({arquivo.nome})",
        responsavel=responsavel,
        ocorrido_em=momento,
    )
    if nota.origem_dados in ("xml", "pdf"):
        lidos = documento.campos_lidos
        sugeridos = documento.campos_sugeridos
        detalhe = f"{lidos} {'campo lido' if lidos == 1 else 'campos lidos'} do {ORIGENS_DADOS[nota.origem_dados]}"
        if sugeridos:
            detalhe += f", {sugeridos} sugerido(s) pelo histórico ou cadastro"
        gravar_evento(
            sessao,
            documento,
            operacao="leitura_automatica",
            resultado="sucesso",
            detalhe=detalhe + "; dados conferidos pelo usuário",
            responsavel=RESPONSAVEL_SISTEMA,
            ocorrido_em=momento + timedelta(milliseconds=1),
        )
    gravar_evento(
        sessao,
        documento,
        operacao="classificacao",
        resultado="sucesso",
        detalhe=f"Classificado em {documento.pasta_destino}",
        responsavel=responsavel,
        ocorrido_em=momento + timedelta(milliseconds=2),
    )
    _salvar_ou_desfazer(sessao, armazenamento, documento.arquivo_caminho)
    return documento


# ---------- Ciclo de vida ----------


def enviar_para_conferencia(sessao: Session, documento_id: str, responsavel: str) -> DocumentoSaida:
    documento = buscar_documento(sessao, documento_id)
    _exigir_status(documento, "enviar para conferência")
    documento.status = "em_conferencia"
    gravar_evento(
        sessao,
        documento,
        operacao="envio_conferencia",
        resultado="pendente",
        detalhe="Enviado para conferência dos dados",
        responsavel=responsavel,
    )
    sessao.commit()
    return documento_saida(documento)


def registrar_inconsistencia(sessao: Session, documento_id: str, observacao: str, responsavel: str) -> DocumentoSaida:
    documento = buscar_documento(sessao, documento_id)
    _exigir_status(documento, "registrar inconsistência")
    documento.status = "inconsistente"
    documento.observacao = observacao
    gravar_evento(
        sessao, documento, operacao="validacao", resultado="falha", detalhe=observacao, responsavel=responsavel
    )
    sessao.commit()
    return documento_saida(documento)


def concluir_classificacao(
    sessao: Session, documento_id: str, dados: ClassificacaoEntrada, responsavel: str
) -> DocumentoSaida:
    """Aplica a classificação, renomeia com o layout vigente e move o arquivo para a pasta de destino."""
    documento = buscar_documento(sessao, documento_id)
    _exigir_status(documento, "classificar")
    if documento.data_emissao and dados.vencimento < documento.data_emissao:
        raise ErroDeNegocio("O vencimento não pode ser anterior à data de emissão da nota.", campo="vencimento")
    _filial_ativa(sessao, dados.filial)

    for campo, valor in dados.model_dump().items():
        setattr(documento, campo, valor)
    _renomear(sessao, documento)
    documento.status = "processado"
    documento.observacao = None
    documento.processado_em = agora()
    documento.responsavel = responsavel

    armazenamento = obter_armazenamento()
    caminho_anterior = caminho_novo = documento.arquivo_caminho
    if armazenamento.existe(caminho_anterior):
        caminho_novo = armazenamento.mover(caminho_anterior, documento.pasta_destino, documento.nome_final)
        documento.arquivo_caminho = caminho_novo

    gravar_evento(
        sessao,
        documento,
        operacao="classificacao",
        resultado="sucesso",
        detalhe=f"Conferido e classificado em {documento.pasta_destino}",
        responsavel=responsavel,
    )
    try:
        sessao.commit()
    except Exception:
        sessao.rollback()
        if caminho_novo != caminho_anterior:  # devolve o arquivo ao lugar de antes
            pasta, _, nome = caminho_anterior.rpartition("/")
            armazenamento.mover(caminho_novo, pasta, nome)
        raise
    return documento_saida(documento, armazenamento)
