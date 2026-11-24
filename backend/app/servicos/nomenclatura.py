"""Layout da renomeação (mesmas regras de ``src/services/nomenclaturaService.js``).

- cada alteração cria uma nova versão; as anteriores ficam guardadas;
- o novo layout vale para as notas processadas a partir dali;
  documentos já organizados mantêm o nome com que foram renomeados;
- salvar um layout idêntico ao vigente não cria versão nova.
"""

from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.erros import ConflitoDeDados, NaoEncontrado
from app.esquemas.nomenclatura import (
    DadosNomeEntrada,
    LayoutEntrada,
    LayoutSaida,
    Opcao,
    OpcaoSegmento,
    OpcoesLayout,
    ParteSaida,
    PreviaSaida,
)
from app.modelos import ModeloNomenclatura
from app.regras.nomenclatura import (
    EXEMPLO,
    FORMATOS_VENCIMENTO,
    SEGMENTOS,
    SEPARADORES,
    DadosNome,
    descrever_layout,
    gerar_nome,
    juntar_partes,
    montar_partes,
    montar_pasta_destino,
)
from app.servicos.uso import contar_documentos_nomeados


def _saida(modelo: ModeloNomenclatura, documentos_nomeados: int = 0) -> LayoutSaida:
    layout = modelo.como_layout()
    return LayoutSaida(
        versao=modelo.versao,
        segmentos=list(modelo.segmentos),
        separador=modelo.separador,
        prefixo_nf=modelo.prefixo_nf,
        formato_vencimento=modelo.formato_vencimento,
        atualizado_em=modelo.criado_em,
        atualizado_por=modelo.criado_por,
        descricao=descrever_layout(layout),
        exemplo=gerar_nome(EXEMPLO, layout),
        documentos_nomeados=documentos_nomeados,
    )


def modelo_vigente(sessao: Session) -> ModeloNomenclatura:
    """Versão mais recente. Usada também pelo registro de documentos (B4)."""
    modelo = sessao.scalar(select(ModeloNomenclatura).order_by(ModeloNomenclatura.versao.desc()).limit(1))
    if modelo is None:  # só acontece se o banco não passou pelas migrações
        raise NaoEncontrado("Nenhum layout de renomeação configurado.")
    return modelo


def obter_layout(sessao: Session) -> LayoutSaida:
    return _saida(modelo_vigente(sessao), contar_documentos_nomeados(sessao))


def listar_versoes(sessao: Session) -> list[LayoutSaida]:
    modelos = sessao.scalars(select(ModeloNomenclatura).order_by(ModeloNomenclatura.versao.desc()))
    return [_saida(m) for m in modelos]


def salvar_layout(sessao: Session, dados: LayoutEntrada, responsavel: str) -> LayoutSaida:
    atual = modelo_vigente(sessao)
    if atual.como_layout() == dados.como_layout():
        return _saida(atual, contar_documentos_nomeados(sessao))

    novo = ModeloNomenclatura(
        versao=atual.versao + 1,
        segmentos=list(dados.segmentos),
        separador=dados.separador,
        prefixo_nf=dados.prefixo_nf,
        formato_vencimento=dados.formato_vencimento,
        criado_por=responsavel,
    )
    sessao.add(novo)
    try:
        sessao.commit()
    except IntegrityError as erro:  # outra pessoa salvou uma versão no mesmo instante
        sessao.rollback()
        raise ConflitoDeDados(
            "O layout acabou de ser alterado por outra pessoa. Recarregue a página e tente de novo."
        ) from erro
    sessao.refresh(novo)
    return _saida(novo, contar_documentos_nomeados(sessao))


def gerar_previa(sessao: Session, dados: DadosNomeEntrada, layout: LayoutEntrada | None = None) -> PreviaSaida:
    if layout is None:
        modelo = modelo_vigente(sessao)
        layout_usado, versao = modelo.como_layout(), modelo.versao
    else:
        layout_usado, versao = layout.como_layout(), None

    dados_nome = DadosNome(**dados.model_dump())
    partes = montar_partes(dados_nome, layout_usado)
    return PreviaSaida(
        nome=juntar_partes(partes, dados.extensao, layout_usado),
        completo=all(p.valor is not None for p in partes),
        partes=[ParteSaida(chave=p.chave, rotulo=p.rotulo, valor=p.valor, modelo=p.modelo) for p in partes],
        pasta_destino=montar_pasta_destino(dados.departamento, dados.filial),
        descricao_layout=descrever_layout(layout_usado),
        versao_layout=versao,
    )


def opcoes_layout() -> OpcoesLayout:
    return OpcoesLayout(
        segmentos=[
            OpcaoSegmento(chave=c, rotulo=s.rotulo, formato=s.formato, origem=s.origem, obrigatorio=s.obrigatorio)
            for c, s in SEGMENTOS.items()
        ],
        separadores=[Opcao(valor=v, rotulo=r) for v, r in SEPARADORES.items()],
        formatos_vencimento=[Opcao(valor=v, rotulo=v) for v in FORMATOS_VENCIMENTO],
    )
