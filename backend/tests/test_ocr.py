"""OCR de PDFs digitalizados."""

from pathlib import Path

import pytest

from app.regras.leitura.pdf import AVISO_OCR, AVISO_SEM_TEXTO, ler_pdf
from app.servicos.ocr import ocr_disponivel
from tests.auxiliares import EXEMPLOS, PDF

DIGITALIZADO = (EXEMPLOS / "danfe-digitalizado.pdf").read_bytes()

TEXTO_RECONHECIDO = """NOTA FISCAL ELETRONICA - DANFE
Emitente: Papelaria Exemplo Comercio Ltda
CNPJ: 11.222.333/0001-81
NF-e No 000.004.521 Serie 1
Data da Emissao: 20/11/2026
Vencimento: 15/12/2026 - Boleto bancario"""


def test_pdf_sem_texto_usa_o_ocr_e_avisa():
    chamadas = []

    def ocr_falso(conteudo):
        chamadas.append(len(conteudo))
        return TEXTO_RECONHECIDO

    resultado = ler_pdf(DIGITALIZADO, ocr=ocr_falso)
    assert chamadas  # o PDF escaneado não tem texto: o OCR foi chamado
    assert resultado.lido_por_ocr is True
    assert resultado.avisos[0] == AVISO_OCR
    assert resultado.campos.numero_nf == "4521"


def test_pdf_com_texto_nao_precisa_de_ocr():
    def ocr_que_nao_deveria_ser_chamado(_):
        raise AssertionError("o OCR não deveria ser usado")

    resultado = ler_pdf(PDF, ocr=ocr_que_nao_deveria_ser_chamado)
    assert resultado.lido_por_ocr is False
    assert resultado.campos.numero_nf == "4521"


def test_sem_ocr_disponivel_pede_preenchimento_manual():
    assert ler_pdf(DIGITALIZADO, ocr=lambda _: None).avisos == [AVISO_SEM_TEXTO]
    assert ler_pdf(DIGITALIZADO).avisos == [AVISO_SEM_TEXTO]


@pytest.mark.skipif(not ocr_disponivel(), reason="Tesseract ou idioma português não instalados neste computador")
def test_ocr_de_verdade_le_o_danfe_digitalizado(cliente):
    resposta = cliente.post("/api/documentos/leitura", files={"arquivo": ("escaneado.pdf", DIGITALIZADO)})
    leitura = resposta.json()
    assert leitura["lidoPorOcr"] is True
    assert leitura["chaveAcesso"] == "26261111222333000181550010000045211123456783"
    campos = leitura["campos"]
    assert (campos["numeroNf"], campos["dataEmissao"], campos["vencimento"]) == ("4521", "2026-11-20", "2026-12-15")
    assert campos["cnpjEmitente"] == "11222333000181"
    assert cliente.get("/api/saude").json()["ocr"] is True


def test_exemplo_digitalizado_nao_tem_texto_selecionavel():
    from pypdf import PdfReader

    assert not (PdfReader(EXEMPLOS / "danfe-digitalizado.pdf").pages[0].extract_text() or "").strip()
    assert Path(EXEMPLOS / "danfe-digitalizado.pdf").stat().st_size < 200_000
