"""Dados e funções compartilhados pelos testes de documentos e lotes."""

import json
from pathlib import Path

EXEMPLOS = Path(__file__).resolve().parents[2] / "exemplos"
XML = (EXEMPLOS / "nfe-demonstrativa.xml").read_bytes()
PDF = (EXEMPLOS / "danfe-demonstrativo.pdf").read_bytes()

# Dados da nota de exemplos/nfe-demonstrativa.xml, como o frontend envia depois da conferência.
NOTA = {
    "cnpjEmitente": "11.222.333/0001-81",
    "numeroNf": "4521",
    "fornecedor": "Papelaria (demonstrativo)",  # vira PAPELARIA pelo cadastro
    "dataEmissao": "2026-11-20",
    "chaveAcesso": "2626 1111 2223 3300 0181 5500 1000 0045 2111 2345 6783",
    "cnpjDestinatario": "12.ABC.345/01DE-35",
    "filial": "REC",
    "departamento": "ADM",
    "tipoReferencia": "OC",
    "numeroReferencia": "4500123456",
    "pagamento": "BB",
    "vencimento": "2026-12-15",
    "origemDados": "xml",
    "leituraAutomatica": {"camposLidos": 9, "camposSugeridos": 1},
}
NOME_ESPERADO = "REC-NF4521-PAPELARIA-ADM-OC4500123456-BB-15.12.2026.xml"

# Segunda nota (sem chave de acesso), para o PDF.
NOTA_PDF = {**NOTA, "numeroNf": "4522", "chaveAcesso": None, "origemDados": "pdf", "departamento": "OPE"}

USUARIO = {}  # o responsável vem do usuário logado


def enviar(cliente, dados=NOTA, conteudo=XML, nome="nota-recebida.xml"):
    return cliente.post(
        "/api/documentos",
        files={"arquivo": (nome, conteudo, "application/octet-stream")},
        data={"dados": json.dumps(dados)},
        headers=USUARIO,
    )


def operacoes(cliente, documento_id):
    eventos = cliente.get(f"/api/documentos/{documento_id}/historico").json()
    return [f"{e['operacao']}/{e['resultado']}" for e in eventos]
