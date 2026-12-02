"""Gera as 20 notas fiscais de TESTE em exemplos/notas-teste/ (sem valor fiscal).

Executar (na pasta nexus-nf):
    backend\\.venv\\Scripts\\python.exe exemplos\\gerar_notas_teste.py

Todas as empresas são FICTÍCIAS (têm "EXEMPLO" ou "TESTE" no nome) e os CNPJs são
números de teste com dígitos verificadores válidos — nenhum pertence a uma empresa real.
"""

import io
from datetime import date
from pathlib import Path

import pypdfium2 as pdfium
from PIL import Image, ImageFilter

PASTA = Path(__file__).resolve().parent / "notas-teste"


# ---------- CNPJ e chave de acesso ----------


def _dv_cnpj(base: str) -> str:
    def digito(parcial: str) -> int:
        pesos = [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2] if len(parcial) == 12 else [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]
        resto = sum((ord(c) - 48) * p for c, p in zip(parcial, pesos, strict=True)) % 11
        return 0 if resto < 2 else 11 - resto

    primeiro = digito(base)
    return f"{base}{primeiro}{digito(base + str(primeiro))}"


def cnpj(base12: str) -> str:
    return _dv_cnpj(base12)


def mascara(c: str) -> str:
    return f"{c[:2]}.{c[2:5]}.{c[5:8]}/{c[8:12]}-{c[12:]}"


def chave_acesso(uf: str, aamm: str, cnpj_emit: str, modelo: str, serie: int, numero: int, codigo: int) -> str:
    base = f"{uf}{aamm}{cnpj_emit}{modelo}{serie:03d}{numero:09d}1{codigo:08d}"
    soma, peso = 0, 2
    for c in reversed(base):
        soma += (ord(c) - 48) * peso
        peso = 2 if peso == 9 else peso + 1
    resto = soma % 11
    return base + str(0 if resto < 2 else 11 - resto)


# ---------- Empresas fictícias ----------

FORNECEDORES = {
    "papelaria": ("PAPELARIA EXEMPLO COMERCIO LTDA", "PAPELARIA EXEMPLO", cnpj("112223330001"), "26"),
    "limpeza": ("LIMPEZA BRILHO EXEMPLO SERVICOS LTDA", "LIMPEZA BRILHO", cnpj("223334440001"), "29"),
    "manutencao": ("MANUTENCAO PREDIAL EXEMPLO LTDA", "MANUTENCAO EXEMPLO", cnpj("334445550001"), "26"),
    "telecom": ("TELECOM EXEMPLO S.A.", "TELECOM EXEMPLO", cnpj("445556660001"), "35"),
    "software": ("SOFTWARE EXEMPLO TECNOLOGIA LTDA", "SOFTWARE EXEMPLO", cnpj("556667770001"), "35"),
    "transportes": ("ALFA TRANSPORTES EXEMPLO LTDA", "ALFA TRANSPORTES", cnpj("AB1CD2EF0001"), "13"),
    "energia": ("ENERGIA EXEMPLO DISTRIBUIDORA S.A.", "ENERGIA EXEMPLO", cnpj("667778880001"), "26"),
    "grafica": ("GRAFICA NOVA EXEMPLO LTDA", "GRAFICA NOVA", cnpj("778889990001"), "26"),
}

# Filiais de TESTE da empresa destinatária (cadastre-as para ver a filial ser identificada pelo CNPJ).
FILIAIS_TESTE = {
    "TSA": ("Filial Teste A", "Recife", "PE", cnpj("889990000001")),
    "TSB": ("Filial Teste B", "Salvador", "BA", cnpj("889990000002")),
}


# ---------- As 20 notas ----------
# (arquivo, formato, fornecedor, NF, emissão, vencimentos, tPag, pedido, filial, descrição, observação do teste)
NOTAS = [
    ("01", "xml", "papelaria", 10231, date(2026, 11, 3), [date(2026, 12, 3)], 15, "4500200101", "TSA", "Papel A4 e material de escritório", "XML completo: todos os campos lidos"),
    ("02", "xml", "limpeza", 5512, date(2026, 11, 5), [date(2026, 12, 5)], 16, "4500200102", "TSB", "Serviço de limpeza — novembro", "Pagamento por depósito (DB)"),
    ("03", "xml", "manutencao", 880, date(2026, 11, 6), [date(2026, 12, 7)], 15, "4500200103", "TSA", "Manutenção do ar-condicionado", "Mesma NF do PDF 19 (teste de repetida no lote)"),
    ("04", "xml", "telecom", 77801, date(2026, 11, 10), [date(2026, 11, 30)], 15, None, "TSA", "Link de internet — novembro", "Fornecedor com CONTRATO (cadastre o contrato 77001)"),
    ("05", "xml", "software", 3045, date(2026, 11, 12), [date(2026, 12, 12), date(2027, 1, 12), date(2027, 2, 12)], 15, "4500200105", "TSB", "Licenças de software (3 parcelas)", "Várias parcelas: usa o primeiro vencimento"),
    ("06", "xml", "transportes", 1290, date(2026, 11, 14), [date(2026, 12, 1)], 16, "4500200106", "TSB", "Frete de mercadorias", "CNPJ alfanumérico do emitente"),
    ("07", "xml", "papelaria", 10297, date(2026, 11, 18), [date(2026, 11, 25)], 15, "4500200107", "TSA", "Toner e cartuchos", "Vencimento já passou (aparece como vencido)"),
    ("08", "xml", "limpeza", 5570, date(2026, 11, 20), [date(2026, 12, 20)], 15, "4500200108", "TSA", "Material de limpeza", "Mesmo fornecedor da 02, outra filial"),
    ("09", "xml", "grafica", 412, date(2026, 11, 21), [date(2026, 12, 21)], 15, "4500200109", "TSB", "Impressão de formulários", "Fornecedor sem cadastro (aparece o aviso em Fornecedores)"),
    ("10", "xml", "manutencao", 901, date(2026, 11, 24), [date(2026, 12, 1)], 16, "4500200110", "TSB", "Troca de lâmpadas", "Vence em poucos dias (notificação)"),
    ("11", "pdf", "telecom", 77815, date(2026, 11, 11), [date(2026, 12, 11)], 15, None, "TSB", "Telefonia fixa — novembro", "PDF com texto (DANFE), fornecedor com contrato"),
    ("12", "pdf", "software", 3061, date(2026, 11, 16), [date(2026, 12, 16)], 15, "4500200112", "TSA", "Suporte técnico mensal", "PDF com texto (DANFE)"),
    ("13", "pdf", "papelaria", 10305, date(2026, 11, 19), [date(2026, 12, 19)], 16, "4500200113", "TSB", "Envelopes e pastas", "PDF com texto, pagamento por depósito"),
    ("14", "pdf", "transportes", 1302, date(2026, 11, 23), [date(2026, 12, 23)], 15, "4500200114", "TSA", "Frete urgente", "PDF com texto, CNPJ alfanumérico"),
    ("15", "escaneado", "limpeza", 5588, date(2026, 11, 25), [date(2026, 12, 26)], 15, "4500200115", "TSA", "Dedetização", "PDF ESCANEADO: lido por OCR"),
    ("16", "escaneado", "grafica", 433, date(2026, 11, 26), [date(2026, 12, 28)], 15, "4500200116", "TSB", "Cartões de visita", "PDF ESCANEADO + fornecedor sem cadastro"),
    ("17", "nf3e", "energia", 66120, date(2026, 11, 9), [date(2026, 12, 2)], 15, None, "TSA", "Energia elétrica — outubro", "Conta de energia (NF3e)"),
    ("18", "copia", "01", None, None, None, None, None, None, None, "Cópia exata da nota 01 (repetida: já registrada)"),
    ("19", "pdf", "manutencao", 880, date(2026, 11, 6), [date(2026, 12, 7)], 15, "4500200103", "TSA", "Manutenção do ar-condicionado", "PDF da mesma NF do XML 03 (repetida no lote)"),
    ("20", "sem-venc", "grafica", 440, date(2026, 11, 27), [], 15, "4500200120", "TSB", "Banner para recepção", "XML sem vencimento: o sistema avisa para preencher"),
]

VALOR_BASE = [1450.00, 3200.00, 780.50, 899.90, 12600.00, 2350.00, 615.40, 940.00, 1180.00, 320.00,
              899.90, 2100.00, 455.00, 1890.00, 1250.00, 380.00, 4870.35, 0, 780.50, 990.00]  # fmt: skip


def _nome_arquivo(numero: str, formato: str, fornecedor: str) -> str:
    extensao = "xml" if formato in ("xml", "nf3e", "sem-venc", "copia") else "pdf"
    return f"{numero}-{fornecedor}-{formato}.{extensao}"


# ---------- XML (NF-e e NF3e) ----------


def xml_nfe(nota, valor: float, chave: str) -> str:
    _, formato, forn, numero, emissao, vencs, tpag, pedido, filial, descricao, _ = nota
    razao, fantasia, cnpj_emit, uf = FORNECEDORES[forn]
    cnpj_dest = FILIAIS_TESTE[filial][3]
    parcelas = "".join(
        f"<dup><nDup>{i + 1:03d}</nDup><dVenc>{v.isoformat()}</dVenc><vDup>{valor / len(vencs):.2f}</vDup></dup>"
        for i, v in enumerate(vencs)
    )
    compra = f"<compra><xPed>{pedido}</xPed></compra>" if pedido else ""
    complementar = f"Documento de TESTE, sem valor fiscal. {descricao}." + (f" Pedido {pedido}." if pedido else "")
    return f"""<?xml version="1.0" encoding="UTF-8"?>
<!-- NOTA DE TESTE DO NEXUS NF — SEM VALOR FISCAL. Empresas e CNPJs fictícios. -->
<nfeProc xmlns="http://www.portalfiscal.inf.br/nfe" versao="4.00">
  <NFe>
    <infNFe Id="NFe{chave}" versao="4.00">
      <ide><cUF>{uf}</cUF><natOp>VENDA</natOp><mod>55</mod><serie>1</serie><nNF>{numero}</nNF>
        <dhEmi>{emissao.isoformat()}T10:00:00-03:00</dhEmi><tpNF>1</tpNF></ide>
      <emit><CNPJ>{cnpj_emit}</CNPJ><xNome>{razao}</xNome><xFant>{fantasia}</xFant></emit>
      <dest><CNPJ>{cnpj_dest}</CNPJ><xNome>EMPRESA DESTINATARIA TESTE ({filial})</xNome></dest>
      <det nItem="1"><prod><cProd>001</cProd><xProd>{descricao.upper()}</xProd><qCom>1.0000</qCom>
        <vProd>{valor:.2f}</vProd></prod></det>
      <total><ICMSTot><vNF>{valor:.2f}</vNF></ICMSTot></total>
      <cobr><fat><nFat>{numero}</nFat><vLiq>{valor:.2f}</vLiq></fat>{parcelas}</cobr>
      <pag><detPag><tPag>{tpag}</tPag><vPag>{valor:.2f}</vPag></detPag></pag>
      {compra}
      <infAdic><infCpl>{complementar}</infCpl></infAdic>
    </infNFe>
  </NFe>
  <protNFe versao="4.00"><infProt><chNFe>{chave}</chNFe></infProt></protNFe>
</nfeProc>
"""


def xml_nf3e(nota, valor: float, chave: str) -> str:
    _, _, forn, numero, emissao, vencs, _, _, filial, descricao, _ = nota
    razao, _, cnpj_emit, uf = FORNECEDORES[forn]
    cnpj_dest = FILIAIS_TESTE[filial][3]
    return f"""<?xml version="1.0" encoding="UTF-8"?>
<!-- CONTA DE ENERGIA DE TESTE (NF3e) — SEM VALOR FISCAL. Empresa e CNPJ fictícios. -->
<nf3eProc xmlns="http://www.portalfiscal.inf.br/nf3e" versao="1.00">
  <NF3e>
    <infNF3e Id="NF3e{chave}" versao="1.00">
      <ide><cUF>{uf}</cUF><mod>66</mod><serie>1</serie><nNF>{numero}</nNF>
        <dhEmi>{emissao.isoformat()}T08:00:00-03:00</dhEmi></ide>
      <emit><CNPJ>{cnpj_emit}</CNPJ><xNome>{razao}</xNome></emit>
      <dest><CNPJ>{cnpj_dest}</CNPJ><xNome>EMPRESA DESTINATARIA TESTE ({filial})</xNome></dest>
      <total><vNF>{valor:.2f}</vNF></total>
      <gFat><CompetFat>202610</CompetFat><dVencFat>{vencs[0].isoformat()}</dVencFat></gFat>
      <pag><detPag><tPag>15</tPag></detPag></pag>
      <infAdic><infCpl>Documento de TESTE, sem valor fiscal. {descricao}.</infCpl></infAdic>
    </infNF3e>
  </NF3e>
  <protNF3e versao="1.00"><infProt><chNF3e>{chave}</chNF3e></infProt></protNF3e>
</nf3eProc>
"""


# ---------- PDF com texto (DANFE simplificado) ----------


def _pdf_texto(linhas: list[str]) -> bytes:
    """PDF mínimo de uma página, com texto selecionável (fonte Helvetica, acentos em WinAnsi)."""

    def escapar(s: str) -> str:
        return s.replace("\\", "\\\\").replace("(", "\\(").replace(")", "\\)")

    comandos = ["BT", "/F1 11 Tf", "14 TL", "50 790 Td"]
    for i, linha in enumerate(linhas):
        tamanho = "/F1 14 Tf" if i == 0 else "/F1 11 Tf"
        comandos += [tamanho, f"({escapar(linha)}) Tj", "T*"]
    comandos.append("ET")
    conteudo = "\n".join(comandos).encode("cp1252")

    objetos = [
        b"<< /Type /Catalog /Pages 2 0 R >>",
        b"<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
        b"<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 5 0 R >> >> /Contents 4 0 R >>",
        b"<< /Length " + str(len(conteudo)).encode() + b" >>\nstream\n" + conteudo + b"\nendstream",
        b"<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>",
    ]
    saida = io.BytesIO()
    saida.write(b"%PDF-1.4\n")
    posicoes = []
    for i, obj in enumerate(objetos, start=1):
        posicoes.append(saida.tell())
        saida.write(f"{i} 0 obj\n".encode() + obj + b"\nendobj\n")
    inicio_xref = saida.tell()
    saida.write(f"xref\n0 {len(objetos) + 1}\n0000000000 65535 f \n".encode())
    for pos in posicoes:
        saida.write(f"{pos:010d} 00000 n \n".encode())
    saida.write(f"trailer\n<< /Size {len(objetos) + 1} /Root 1 0 R >>\nstartxref\n{inicio_xref}\n%%EOF\n".encode())
    return saida.getvalue()


def danfe(nota, valor: float, chave: str) -> bytes:
    _, _, forn, numero, emissao, vencs, tpag, pedido, filial, descricao, _ = nota
    razao, _, cnpj_emit, _ = FORNECEDORES[forn]
    cnpj_dest = FILIAIS_TESTE[filial][3]
    numero_formatado = f"{numero:09d}"
    numero_formatado = f"{numero_formatado[:3]}.{numero_formatado[3:6]}.{numero_formatado[6:]}"
    pagamento = "Boleto bancario" if tpag == 15 else "Deposito bancario"
    linhas = [
        "DANFE - DOCUMENTO AUXILIAR DA NOTA FISCAL ELETRONICA (TESTE - SEM VALOR FISCAL)",
        f"RECEBEMOS DE {razao} OS PRODUTOS E/OU SERVICOS CONSTANTES DA NOTA FISCAL INDICADA AO LADO",
        f"Emitente: {razao}",
        f"CNPJ: {mascara(cnpj_emit)}",
        f"NF-e No {numero_formatado} Serie 1",
        "Chave de acesso: " + " ".join(chave[i : i + 4] for i in range(0, 44, 4)),
        f"Destinatario: EMPRESA DESTINATARIA TESTE ({filial})   CNPJ: {mascara(cnpj_dest)}",
        f"Data da Emissao: {emissao.strftime('%d/%m/%Y')}",
        f"Descricao: {descricao}",
        f"Valor total da nota: R$ {valor:,.2f}".replace(",", "X").replace(".", ",").replace("X", "."),
        f"Vencimento: {vencs[0].strftime('%d/%m/%Y')} - {pagamento}",
    ]
    if pedido:
        linhas.append(f"Pedido de compra {pedido}")
    linhas.append("Documento gerado para testes do sistema NEXUS NF.")
    return _pdf_texto(linhas)


def escanear(pdf: bytes, angulo: float) -> bytes:
    """Transforma o PDF em imagem (como uma folha passada no scanner): sem texto selecionável."""
    pagina = pdfium.PdfDocument(pdf)[0]
    imagem = pagina.render(scale=200 / 72).to_pil().convert("L")
    imagem = imagem.filter(ImageFilter.GaussianBlur(0.6)).rotate(angulo, expand=True, fillcolor=255)
    saida = io.BytesIO()
    Image.Image.save(imagem, saida, "PDF", resolution=200)
    return saida.getvalue()


# ---------- Geração ----------


def gerar() -> list[tuple[str, str]]:
    PASTA.mkdir(exist_ok=True)
    for antigo in PASTA.glob("[0-9][0-9]-*"):
        antigo.unlink()
    gerados = {}
    for indice, nota in enumerate(NOTAS):
        numero_arquivo, formato, forn = nota[0], nota[1], nota[2]
        if formato == "copia":
            origem = gerados[forn]
            destino = PASTA / f"{numero_arquivo}-copia-da-nota-{forn}.xml"
            destino.write_bytes(origem.read_bytes())
            gerados[numero_arquivo] = destino
            continue
        _, _, _, numero, emissao, _, _, _, _, _, _ = nota
        _, _, cnpj_emit, uf = FORNECEDORES[forn]
        modelo = "66" if formato == "nf3e" else "55"
        chave = chave_acesso(uf, emissao.strftime("%y%m"), cnpj_emit, modelo, 1, numero, 10000000 + numero)
        valor = VALOR_BASE[indice]
        caminho = PASTA / _nome_arquivo(numero_arquivo, formato, forn)
        if formato in ("xml", "sem-venc"):
            caminho.write_text(xml_nfe(nota, valor, chave), "utf-8")
        elif formato == "nf3e":
            caminho.write_text(xml_nf3e(nota, valor, chave), "utf-8")
        elif formato == "pdf":
            caminho.write_bytes(danfe(nota, valor, chave))
        elif formato == "escaneado":
            caminho.write_bytes(escanear(danfe(nota, valor, chave), angulo=0.5 if indice % 2 else -0.4))
        gerados[numero_arquivo] = caminho
    return [(n, p.name) for n, p in gerados.items()]


if __name__ == "__main__":
    for numero, nome in gerar():
        print(numero, nome)
    print("Filiais de teste:", {s: (d[0], mascara(d[3])) for s, d in FILIAIS_TESTE.items()})
    print("Fornecedores:", {k: (v[1], mascara(v[2])) for k, v in FORNECEDORES.items()})
