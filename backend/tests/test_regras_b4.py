"""Regras puras da etapa B4: chave de acesso, períodos, vencimento e datas em UTC."""

from datetime import UTC, date, datetime
from zoneinfo import ZoneInfo

import pytest

from app.core.armazenamento import Armazenamento
from app.regras.chave_acesso import decompor_chave_acesso, encontrar_chave_acesso, validar_chave_acesso
from app.regras.periodos import intervalo_do_periodo, situacao_vencimento

CHAVE = "26261111222333000181550010000045211123456783"
RECIFE = ZoneInfo("America/Recife")


def test_chave_de_acesso_igual_ao_frontend():
    assert validar_chave_acesso(CHAVE)
    assert not validar_chave_acesso(CHAVE[:-1] + "4")  # dígito verificador errado
    assert not validar_chave_acesso("99" + CHAVE[2:])  # UF inexistente
    assert decompor_chave_acesso(CHAVE) == {
        "cnpj_emitente": "11222333000181",
        "modelo": "55",
        "serie": "1",
        "numero_nf": "4521",
    }
    texto_danfe = "CHAVE DE ACESSO 2626 1111 2223 3300 0181 5500 1000 0045 2111 2345 6783 Consulta…"
    assert encontrar_chave_acesso(texto_danfe) == CHAVE
    assert encontrar_chave_acesso("sem chave aqui") is None


def test_periodos_usam_o_fuso_da_empresa():
    # 01h00 UTC do dia 24 ainda é dia 23 em Recife (UTC−3).
    agora = datetime(2026, 11, 24, 1, 0, tzinfo=UTC)
    inicio, fim = intervalo_do_periodo("7d", None, None, agora, RECIFE)
    assert inicio == datetime(2026, 11, 17, tzinfo=RECIFE)
    assert fim.date() == date(2026, 11, 23)

    inicio, _ = intervalo_do_periodo("mes", None, None, agora, RECIFE)
    assert inicio.date() == date(2026, 11, 1)
    assert intervalo_do_periodo("tudo", None, None, agora, RECIFE) is None
    assert intervalo_do_periodo("personalizado", None, None, agora, RECIFE) is None
    inicio, fim = intervalo_do_periodo("personalizado", date(2026, 1, 1), None, agora, RECIFE)
    assert (inicio.date(), fim) == (date(2026, 1, 1), None)


@pytest.mark.parametrize(
    ("vencimento", "esperado"),
    [
        (date(2026, 11, 22), "vencido"),
        (date(2026, 11, 23), "proximo"),
        (date(2026, 11, 30), "proximo"),
        (date(2026, 12, 1), "futuro"),
        (None, None),
    ],
)
def test_situacao_do_vencimento(vencimento, esperado):
    assert situacao_vencimento(vencimento, date(2026, 11, 23)) == esperado


def test_datas_gravadas_em_utc_voltam_com_fuso(sessao):
    from app.modelos import Lote

    horario_recife = datetime(2026, 11, 23, 9, 30, tzinfo=RECIFE)
    sessao.add(Lote(id="lot-teste", criado_em=horario_recife, criado_por="x", total_arquivos=0, total_registrados=0))
    sessao.commit()
    sessao.expire_all()
    lido = sessao.get(Lote, "lot-teste").criado_em
    assert lido == horario_recife
    assert lido.tzinfo is not None


def test_armazenamento_nao_sai_da_pasta(tmp_path):
    armazenamento = Armazenamento(tmp_path)
    with pytest.raises(ValueError):
        armazenamento.caminho_absoluto("../fora.txt")
    armazenamento.salvar(b"a", "recebidos/x.pdf")
    armazenamento.salvar(b"b", "recebidos/y.pdf")
    primeiro = armazenamento.mover("recebidos/x.pdf", "/DOCUMENTOS/ADM/REC/", "NOTA.pdf")
    segundo = armazenamento.mover("recebidos/y.pdf", "/DOCUMENTOS/ADM/REC/", "NOTA.pdf")
    assert (primeiro, segundo) == ("DOCUMENTOS/ADM/REC/NOTA.pdf", "DOCUMENTOS/ADM/REC/NOTA (2).pdf")
