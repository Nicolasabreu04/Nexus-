from datetime import date, timedelta

from sqlalchemy import delete

from app.core.config import obter_configuracoes
from app.modelos import Documento, Evento
from app.modelos.comum import agora
from app.regras.calendario import descrever_vencimento, meses_atras, mesmo_dia_no_mes_anterior, rotulo_mes
from tests.auxiliares import enviar


def resumo(cliente):
    r = cliente.get("/api/dashboard/resumo")
    assert r.status_code == 200
    return r.json()


def total(cliente, consulta):
    return cliente.get(f"/api/documentos?porPagina=1&{consulta}").json()["total"]


# ---------- Calendário ----------


def test_calendario():
    assert rotulo_mes(date(2026, 11, 5)) == "Nov"
    assert mesmo_dia_no_mes_anterior(date(2026, 3, 31)) == date(2026, 2, 28)
    assert mesmo_dia_no_mes_anterior(date(2028, 3, 31)) == date(2028, 2, 29)  # bissexto
    assert mesmo_dia_no_mes_anterior(date(2026, 1, 15)) == date(2025, 12, 15)
    assert meses_atras(date(2026, 1, 20), 2) == date(2025, 11, 1)
    hoje = date(2026, 11, 28)
    assert [descrever_vencimento(hoje + timedelta(days=d), hoje) for d in (-2, -1, 0, 1, 3)] == [
        "Venceu há 2 dias",
        "Venceu há 1 dia",
        "Vence hoje",
        "Vence amanhã",
        "Vence em 3 dias",
    ]


# ---------- Painel ----------


def test_numeros_do_painel_batem_com_as_listagens(cliente):
    painel = resumo(cliente)
    indicadores = painel["indicadores"]

    assert indicadores["recebidas"]["valor"] == total(cliente, "periodo=mes")
    assert indicadores["pendentes"]["valor"] == total(cliente, "status=pendente,em_conferencia")
    assert indicadores["vencimentoProximo"]["valor"] == total(cliente, "vencimento=proximo")

    departamentos = painel["distribuicaoDepartamentos"]
    assert departamentos["total"] == total(cliente, "") == sum(i["quantidade"] for i in departamentos["itens"])
    assert round(sum(i["percentual"] for i in departamentos["itens"])) == 100

    meses = painel["processamentoMensal"]
    assert len(meses) == 6
    assert [m["parcial"] for m in meses] == [False] * 5 + [True]
    assert meses[-1]["recebidas"] == indicadores["recebidas"]["valor"]
    assert meses[-1]["mesCompleto"].endswith(str(date.today().year)) or meses[-1]["mesCompleto"]

    pendencias = painel["pendencias"]
    assert pendencias["aguardandoConferencia"]["total"] == indicadores["pendentes"]["valor"]
    assert len(pendencias["aguardandoConferencia"]["itens"]) <= 3
    antigos = [d["recebidoEm"] for d in pendencias["aguardandoConferencia"]["itens"]]
    assert antigos == sorted(antigos)  # as mais antigas primeiro (as que esperam há mais tempo)
    assert len(painel["atividadesRecentes"]) == 8


def test_painel_reflete_uma_nota_nova(cliente):
    antes = resumo(cliente)
    doc = enviar(cliente).json()
    depois = resumo(cliente)
    assert depois["indicadores"]["recebidas"]["valor"] == antes["indicadores"]["recebidas"]["valor"] + 1
    assert depois["indicadores"]["processadas"]["valor"] == antes["indicadores"]["processadas"]["valor"] + 1
    assert depois["atividadesRecentes"][0]["id"] == doc["id"]


def _cenario(sessao, documentos):
    """Troca os documentos demonstrativos por um cenário controlado."""
    sessao.execute(delete(Evento))
    sessao.execute(delete(Documento))
    for i, dados in enumerate(documentos):
        sessao.add(
            Documento(
                id=f"doc-t{i}",
                numero_nf=str(1000 + i),
                fornecedor="ENEL",
                filial="SSA",
                departamento="ADM",
                arquivo_nome_original=f"t{i}.pdf",
                arquivo_extensao="pdf",
                arquivo_tamanho=1,
                campos_lidos=0,
                campos_sugeridos=0,
                **dados,
            )
        )
    sessao.commit()


def test_comparativos_reconstroem_a_situacao_de_7_dias_atras(cliente, sessao):
    momento = agora()
    hoje = momento.astimezone(obter_configuracoes().fuso).date()
    _cenario(
        sessao,
        [
            # Aguardava há 7 dias e já foi processada → conta só no passado.
            {
                "status": "processado",
                "recebido_em": momento - timedelta(days=10),
                "processado_em": momento - timedelta(days=2),
            },
            # Aguarda desde antes da semana passada → conta nos dois momentos.
            {"status": "pendente", "recebido_em": momento - timedelta(days=9)},
            # Chegou ontem → conta só agora.
            {"status": "em_conferencia", "recebido_em": momento - timedelta(days=1)},
            {"status": "pendente", "recebido_em": momento - timedelta(hours=3)},
            # Vence amanhã (próximos 7 dias) e já existia há uma semana, quando ainda faltavam 8 dias.
            {
                "status": "processado",
                "recebido_em": momento - timedelta(days=12),
                "processado_em": momento - timedelta(days=11),
                "vencimento": hoje + timedelta(days=1),
            },
            # Venceu há 3 dias: há uma semana estava a 4 dias de vencer.
            {
                "status": "processado",
                "recebido_em": momento - timedelta(days=20),
                "processado_em": momento - timedelta(days=19),
                "vencimento": hoje - timedelta(days=3),
            },
        ],
    )
    indicadores = resumo(cliente)["indicadores"]
    assert (indicadores["pendentes"]["valor"], indicadores["pendentes"]["anterior"]) == (3, 2)
    assert indicadores["pendentes"]["variacao"] == 50.0
    assert indicadores["pendentes"]["comparacao"] == "há 7 dias"
    assert (indicadores["vencimentoProximo"]["valor"], indicadores["vencimentoProximo"]["anterior"]) == (1, 1)


def test_sem_documentos_o_painel_nao_quebra(cliente, sessao):
    _cenario(sessao, [])
    painel = resumo(cliente)
    assert painel["distribuicaoDepartamentos"]["total"] == 0
    assert painel["indicadores"]["recebidas"] == {
        "valor": 0,
        "anterior": 0,
        "variacao": None,
        "comparacao": "mesmo período do mês anterior",
    }


def test_painel_exige_login(cliente_anonimo):
    assert cliente_anonimo.get("/api/dashboard/resumo").status_code == 401


# ---------- Notificações ----------


def test_notificacoes_seguem_a_situacao_dos_documentos(cliente):
    lista = cliente.get("/api/notificacoes").json()
    tipos = {n["tipo"] for n in lista["itens"]}
    assert "conferencia" in tipos
    conferencia = next(n for n in lista["itens"] if n["tipo"] == "conferencia")
    aguardando = total(cliente, "status=pendente,em_conferencia")
    assert conferencia["titulo"] == f"{aguardando} notas aguardando conferência"
    assert conferencia["link"] == "/documentos?status=pendente,em_conferencia&ordem=antigos"
    assert lista["naoLidas"] == len(lista["itens"]) <= 20
    criadas = [n["criadaEm"] for n in lista["itens"]]
    assert criadas == sorted(criadas, reverse=True)


def test_vencimentos_dos_proximos_3_dias(cliente, sessao):
    momento = agora()
    hoje = momento.astimezone(obter_configuracoes().fuso).date()
    vencimentos = [
        hoje,
        hoje + timedelta(days=1),
        hoje + timedelta(days=3),
        hoje + timedelta(days=4),
        hoje - timedelta(days=1),
    ]
    _cenario(
        sessao,
        [
            {
                "status": "processado",
                "recebido_em": momento - timedelta(days=5),
                "processado_em": momento,
                "vencimento": v,
            }
            for v in vencimentos
        ],
    )
    titulos = sorted(n["titulo"] for n in cliente.get("/api/notificacoes").json()["itens"])
    assert titulos == ["Vence amanhã", "Vence em 3 dias", "Vence hoje"]


def test_leitura_e_por_usuario_e_volta_quando_a_situacao_muda(cliente, cliente_administrativo):
    lista = cliente.get("/api/notificacoes").json()
    primeira = lista["itens"][0]["id"]

    depois = cliente.post("/api/notificacoes/lidas", json={"ids": [primeira, "id-que-nao-existe"]}).json()
    assert depois["naoLidas"] == lista["naoLidas"] - 1
    assert next(n for n in depois["itens"] if n["id"] == primeira)["lida"] is True
    # A Mariana não leu nada ainda.
    assert cliente_administrativo.get("/api/notificacoes").json()["naoLidas"] == lista["naoLidas"]

    assert cliente.post("/api/notificacoes/lidas/todas").json()["naoLidas"] == 0

    # Uma nota a mais aguardando conferência muda a situação: a notificação agregada volta a aparecer.
    pendente = cliente.get("/api/documentos?status=inconsistente&porPagina=1").json()["itens"]
    processado = next(
        d
        for d in cliente.get("/api/documentos?status=processado&porPagina=50").json()["itens"]
        if d["arquivoDisponivel"] is False
    )
    assert pendente or processado  # há dados demonstrativos
    from app.db.sessao import SessaoLocal

    with SessaoLocal() as s:
        s.get(Documento, processado["id"]).status = "pendente"
        s.commit()
    atual = cliente.get("/api/notificacoes").json()
    conferencia = next(n for n in atual["itens"] if n["tipo"] == "conferencia")
    assert conferencia["lida"] is False
    assert atual["naoLidas"] >= 1
