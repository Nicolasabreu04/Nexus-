"""Mesmos casos de tests/leitura/leitura-documentos.test.js do frontend."""

from datetime import date

from app.regras.leitura.comum import extrair_referencia
from app.regras.leitura.pdf import AVISO_SEM_TEXTO, ler_pdf, ler_texto
from app.regras.leitura.xml import ler_xml
from tests.auxiliares import PDF, XML

CHAVE = "26261111222333000181550010000045211123456783"
CHAVE_EM_GRUPOS = " ".join(CHAVE[i : i + 4] for i in range(0, 44, 4))


def test_xml_demonstrativo_de_nfe():
    resultado = ler_xml(XML)
    assert resultado.tipo_documento == "NF-e"
    assert resultado.chave_acesso == CHAVE
    assert vars(resultado.campos) == {
        "cnpj_emitente": "11222333000181",
        "numero_nf": "4521",
        "fornecedor": "PAPELARIA",
        "data_emissao": date(2026, 11, 20),
        "cnpj_destinatario": "12ABC34501DE35",
        "tipo_referencia": "OC",
        "numero_referencia": "4500123456",
        "pagamento": "BB",
        "vencimento": date(2026, 12, 15),
    }


def test_conta_de_energia_nf3e_com_contrato_nas_informacoes_complementares():
    resultado = ler_xml(
        """<NF3e xmlns="http://www.portalfiscal.inf.br/nf3e"><infNF3e Id="NF3e0">
        <ide><nNF>778899</nNF><dhEmi>2026-11-10T08:00:00-03:00</dhEmi></ide>
        <emit><CNPJ>11222333000181</CNPJ><xNome>DISTRIBUIDORA DE ENERGIA EXEMPLO</xNome></emit>
        <gFat><dVencFat>2026-12-05</dVencFat></gFat>
        <infAdic><infCpl>Contrato nº 55123 - consumo de novembro</infCpl></infAdic>
      </infNF3e></NF3e>""".encode()
    )
    assert resultado.tipo_documento == "NF3e"
    assert (resultado.campos.numero_nf, resultado.campos.vencimento) == ("778899", date(2026, 12, 5))
    assert (resultado.campos.tipo_referencia, resultado.campos.numero_referencia) == ("CTT", "55123")


def test_varias_parcelas_usa_o_primeiro_vencimento():
    resultado = ler_xml(
        b"<NFe><infNFe><ide><nNF>1</nNF></ide><emit><xNome>X</xNome></emit>"
        b"<cobr><dup><dVenc>2026-12-20</dVenc></dup><dup><dVenc>2026-12-10</dVenc></dup></cobr></infNFe></NFe>"
    )
    assert resultado.campos.vencimento == date(2026, 12, 10)
    assert resultado.avisos == ["A nota possui 2 parcelas; foi usado o primeiro vencimento (10/12/2026)."]


def test_avisa_quando_o_xml_nao_e_nota_ou_nao_tem_vencimento():
    assert "não foi reconhecido" in ler_xml(b"<pedido><numero>1</numero></pedido>").avisos[0]
    sem_vencimento = ler_xml(b"<NFe><infNFe><ide><nNF>1</nNF></ide><emit><xNome>X</xNome></emit></infNFe></NFe>")
    assert "vencimento" in " ".join(sem_vencimento.avisos)
    assert "corrompido" in ler_xml(b"<NFe><infNFe>").avisos[0]


def test_recusa_xml_malicioso():
    """'Bilhão de risadas': entidades que se multiplicam até travar o servidor."""
    bomba = b"""<?xml version="1.0"?>
    <!DOCTYPE l [<!ENTITY a "aaaaaaaaaa"><!ENTITY b "&a;&a;&a;&a;&a;&a;&a;&a;&a;&a;">
    <!ENTITY c "&b;&b;&b;&b;&b;&b;&b;&b;&b;&b;">]><NFe><infNFe>&c;</infNFe></NFe>"""
    assert "corrompido" in ler_xml(bomba).avisos[0]
    externo = b"""<?xml version="1.0"?><!DOCTYPE x [<!ENTITY f SYSTEM "file:///c:/windows/win.ini">]>
    <NFe><infNFe><emit><xNome>&f;</xNome></emit></infNFe></NFe>"""
    assert "corrompido" in ler_xml(externo).avisos[0]


def test_danfe_lido_pelos_rotulos_e_pela_chave():
    resultado = ler_texto(f"""RECEBEMOS DE PAPELARIA EXEMPLO LTDA OS PRODUTOS
NF-e Nº 000.004.521
CHAVE DE ACESSO {CHAVE_EM_GRUPOS}
DESTINATÁRIO CNPJ 12.ABC.345/01DE-35 DATA DA EMISSÃO 20/11/2026
FATURA Venc. 15/12/2026 Boleto
Pedido de compra 4500123456""")
    assert resultado.chave_acesso == CHAVE
    assert resultado.tipo_documento == "DANFE"
    campos = resultado.campos
    assert campos.cnpj_emitente == "11222333000181"
    assert campos.numero_nf == "4521"
    assert campos.fornecedor == "PAPELARIA EXEMPLO LTDA"
    assert campos.data_emissao == date(2026, 11, 20)
    assert campos.cnpj_destinatario == "12ABC34501DE35"
    assert campos.vencimento == date(2026, 12, 15)
    assert campos.pagamento == "BB"
    assert (campos.tipo_referencia, campos.numero_referencia) == ("OC", "4500123456")


def test_pdf_real_de_exemplo():
    """exemplos/danfe-demonstrativo.pdf, lido com o pypdf."""
    resultado = ler_pdf(PDF)
    assert resultado.chave_acesso == CHAVE
    campos = resultado.campos
    assert (campos.numero_nf, campos.cnpj_emitente, campos.cnpj_destinatario) == (
        "4521",
        "11222333000181",
        "12ABC34501DE35",
    )
    assert (campos.data_emissao, campos.vencimento) == (date(2026, 11, 20), date(2026, 12, 15))
    assert campos.pagamento == "BB"
    assert campos.fornecedor == "PAPELARIA EXEMPLO COMERCIO LTDA"


def test_pdf_sem_texto_ou_corrompido():
    assert ler_texto("   ").avisos == [AVISO_SEM_TEXTO]
    assert "Não foi possível abrir o PDF" in ler_pdf(b"%PDF-1.4 quebrado").avisos[0]


def test_ordem_de_compra_e_contrato_em_texto_livre():
    assert extrair_referencia("OC987654") == ("OC", "987654")
    assert extrair_referencia("Ref. contrato: 555 e pedido 777") == ("CTT", "555")
    assert extrair_referencia("sem referência") is None
