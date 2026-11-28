"""Leitura do XML oficial da nota fiscal — dados estruturados, sem adivinhação.

Mesmas regras de ``src/utils/leitura/nfeXml.js``. Suporta NF-e/NFC-e (modelos 55/65),
NF3e (energia elétrica, modelo 66) e NFS-e no padrão nacional.

O XML é interpretado com ``defusedxml``, que recusa XML malicioso (entidades que
se multiplicam até travar o servidor, referências a arquivos externos etc.).
"""

from xml.etree.ElementTree import Element

from defusedxml import DefusedXmlException
from defusedxml.ElementTree import ParseError, fromstring

from app.regras.chave_acesso import validar_chave_acesso
from app.regras.leitura import CamposLidos, ResultadoLeitura
from app.regras.leitura.comum import (
    PAGAMENTO_POR_TPAG,
    cnpj_valido,
    data_iso,
    extrair_referencia,
    sem_zeros_a_esquerda,
    somente_digitos,
)


def _nome_local(tag: str) -> str:
    """'{http://www.portalfiscal.inf.br/nfe}emit' → 'emit' (ignora o namespace)."""
    return tag.rsplit("}", 1)[-1] if isinstance(tag, str) else ""


def _elementos(raiz: Element | None, nome: str) -> list[Element]:
    return [e for e in raiz.iter() if _nome_local(e.tag) == nome] if raiz is not None else []


def _elemento(raiz: Element | None, *caminho: str) -> Element | None:
    """Segue um caminho de tags: _elemento(doc, 'emit', 'CNPJ') → primeiro <CNPJ> dentro do primeiro <emit>."""
    atual = raiz
    for nome in caminho:
        encontrados = _elementos(atual, nome)
        if not encontrados:
            return None
        atual = encontrados[0]
    return atual


def _texto(raiz: Element | None, *caminho: str) -> str | None:
    elemento = _elemento(raiz, *caminho)
    return (elemento.text or "").strip() or None if elemento is not None else None


def _tipo(doc: Element) -> str | None:
    if _elemento(doc, "infNFe") is not None:
        return "NFC-e" if _texto(doc, "ide", "mod") == "65" else "NF-e"
    if _elemento(doc, "infNF3e") is not None:
        return "NF3e"
    if _elemento(doc, "infNFSe") is not None or _elemento(doc, "infDPS") is not None:
        return "NFS-e"
    return None


def _chave(doc: Element) -> str | None:
    informada = _texto(doc, "chNFe") or _texto(doc, "chNF3e")
    if not informada:
        inf = _elemento(doc, "infNFe")
        inf = inf if inf is not None else _elemento(doc, "infNF3e")
        identificador = inf.get("Id") if inf is not None else None
        if identificador:
            informada = identificador.removeprefix("NF3e").removeprefix("NFe")
    return informada if informada and validar_chave_acesso(informada) else None


def _referencia(doc: Element) -> tuple[str, str] | None:
    contrato = somente_digitos(_texto(doc, "compra", "xCont"))
    if contrato:
        return "CTT", contrato[-12:]
    pedido = somente_digitos(_texto(doc, "compra", "xPed") or _texto(doc, "det", "prod", "xPed"))
    if pedido:
        return "OC", pedido[-12:]
    # Muitos emissores informam OC/contrato apenas nas informações complementares.
    complementares = " ".join(_texto(doc, tag) or "" for tag in ("infCpl", "xInfComp", "infAdFisco"))
    return extrair_referencia(complementares)


def _sem_leitura(aviso: str) -> ResultadoLeitura:
    return ResultadoLeitura(avisos=[aviso])


def ler_xml(conteudo: bytes) -> ResultadoLeitura:
    try:
        doc = fromstring(conteudo)
    except (ParseError, DefusedXmlException, ValueError):
        return _sem_leitura("O arquivo XML está corrompido ou incompleto — preencha os dados manualmente.")

    tipo = _tipo(doc)
    if not tipo:
        return _sem_leitura("O XML não foi reconhecido como nota fiscal (NF-e, NF3e ou NFS-e).")

    avisos: list[str] = []
    emitente = _elemento(doc, "emit")
    nomes = [nome for nome in (_texto(emitente, "xFant"), _texto(emitente, "xNome")) if nome]
    numero = _texto(doc, "ide", "nNF") or _texto(doc, "nNFSe") or _texto(doc, "nNF")

    vencimentos = sorted(
        filter(None, (data_iso(e.text) for e in _elementos(doc, "dVenc") + _elementos(doc, "dVencFat")))
    )
    if len(vencimentos) > 1:
        primeiro = vencimentos[0].strftime("%d/%m/%Y")
        avisos.append(f"A nota possui {len(vencimentos)} parcelas; foi usado o primeiro vencimento ({primeiro}).")
    if not vencimentos:
        avisos.append("O XML não informa a data de vencimento — preencha manualmente.")

    pagamento = next(
        (
            PAGAMENTO_POR_TPAG[int(t.text.strip())]
            for t in _elementos(doc, "tPag")
            if (t.text or "").strip().isdigit() and int(t.text.strip()) in PAGAMENTO_POR_TPAG
        ),
        None,
    )
    referencia = _referencia(doc)
    emissao = _texto(doc, "ide", "dhEmi") or _texto(doc, "ide", "dEmi") or _texto(doc, "dhEmi")

    campos = CamposLidos(
        cnpj_emitente=cnpj_valido(_texto(emitente, "CNPJ")),
        numero_nf=sem_zeros_a_esquerda(somente_digitos(numero))[:9] or None if numero else None,
        fornecedor=nomes[0] if nomes else None,
        data_emissao=data_iso(emissao),
        cnpj_destinatario=cnpj_valido(_texto(doc, "dest", "CNPJ") or _texto(doc, "toma", "CNPJ")),
        tipo_referencia=referencia[0] if referencia else None,
        numero_referencia=referencia[1] if referencia else None,
        pagamento=pagamento,
        vencimento=vencimentos[0] if vencimentos else None,
    )
    return ResultadoLeitura(
        tipo_documento=tipo, campos=campos, nomes_fornecedor=nomes, chave_acesso=_chave(doc), avisos=avisos
    )
