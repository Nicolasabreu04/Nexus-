"""OCR: leitura de PDFs digitalizados (imagem), com o programa Tesseract.

Usado só quando o PDF não tem texto selecionável — por exemplo, uma nota passada
no scanner. As páginas viram imagem (pypdfium2) e o Tesseract reconhece o texto
em português; depois, o texto passa pelas mesmas regras de leitura do DANFE.

Instalação (uma vez por computador):
    winget install --id UB-Mannheim.TesseractOCR
    npm run api:ocr          ← confere e baixa o idioma português, se faltar

Sem o Tesseract, o sistema continua funcionando: o PDF digitalizado só não é lido.
"""

import shutil
import subprocess
import tempfile
import urllib.request
from pathlib import Path

from app.core.config import obter_configuracoes

# Caminho padrão do instalador do Windows (UB Mannheim).
_CAMINHOS_WINDOWS = (
    Path("C:/Program Files/Tesseract-OCR/tesseract.exe"),
    Path.home() / "AppData/Local/Programs/Tesseract-OCR/tesseract.exe",
)
_IDIOMA = "por"
_URL_IDIOMA = "https://github.com/tesseract-ocr/tessdata_fast/raw/main/por.traineddata"
_TEMPO_MAXIMO_POR_PAGINA = 60  # segundos


def localizar_tesseract() -> str | None:
    config = obter_configuracoes()
    if config.tesseract_cmd:
        return config.tesseract_cmd if Path(config.tesseract_cmd).exists() else None
    encontrado = shutil.which("tesseract")
    if encontrado:
        return encontrado
    return next((str(c) for c in _CAMINHOS_WINDOWS if c.exists()), None)


def _arquivo_idioma() -> Path:
    return obter_configuracoes().tessdata_dir / f"{_IDIOMA}.traineddata"


def ocr_disponivel() -> bool:
    config = obter_configuracoes()
    return config.ocr_ativo and localizar_tesseract() is not None and _arquivo_idioma().exists()


def extrair_texto_ocr(conteudo: bytes) -> str | None:
    """Texto das primeiras páginas reconhecido por OCR; None se o OCR não estiver disponível ou falhar."""
    if not ocr_disponivel():
        return None
    import pypdfium2 as pdfium  # importado só quando é preciso (biblioteca grande)

    config = obter_configuracoes()
    comando = localizar_tesseract()
    textos = []
    try:
        documento = pdfium.PdfDocument(conteudo)
        with tempfile.TemporaryDirectory() as pasta:
            for indice in range(min(len(documento), config.ocr_maximo_paginas)):
                imagem = Path(pasta) / f"pagina-{indice + 1}.png"
                # 300 dpi: resolução recomendada para o Tesseract.
                documento[indice].render(scale=300 / 72).to_pil().convert("L").save(imagem)
                resultado = subprocess.run(  # noqa: S603 - comando fixo, sem shell, argumentos em lista
                    [comando, str(imagem), "stdout", "-l", _IDIOMA, "--tessdata-dir", str(config.tessdata_dir)],
                    capture_output=True,
                    text=True,
                    encoding="utf-8",
                    timeout=_TEMPO_MAXIMO_POR_PAGINA,
                    check=False,
                )
                if resultado.returncode == 0:
                    textos.append(resultado.stdout)
        documento.close()
    except (OSError, ValueError, subprocess.SubprocessError, pdfium.PdfiumError):
        return None
    texto = "\n".join(textos).strip()
    return texto or None


def situacao() -> str:
    if not obter_configuracoes().ocr_ativo:
        return "desativado"
    if localizar_tesseract() is None:
        return "Tesseract não encontrado (winget install --id UB-Mannheim.TesseractOCR)"
    if not _arquivo_idioma().exists():
        return "idioma português não instalado (npm run api:ocr)"
    return "disponível"


if __name__ == "__main__":
    arquivo = _arquivo_idioma()
    if localizar_tesseract() and not arquivo.exists():
        print(f"Baixando o idioma português do Tesseract para {arquivo} …")
        arquivo.parent.mkdir(parents=True, exist_ok=True)
        urllib.request.urlretrieve(_URL_IDIOMA, arquivo)  # noqa: S310 - endereço fixo do projeto Tesseract
    print("Tesseract:", localizar_tesseract() or "não encontrado")
    print("OCR:", situacao())
