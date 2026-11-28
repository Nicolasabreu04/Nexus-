"""Verificação de saúde: confirma que a API está no ar e que o banco responde."""

from datetime import UTC, datetime
from typing import Annotated, Literal

from fastapi import APIRouter, Depends, Response, status
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app import __version__
from app.core.config import obter_configuracoes
from app.db.sessao import banco_disponivel, obter_sessao
from app.servicos.ocr import ocr_disponivel

router = APIRouter(tags=["Sistema"])


class Saude(BaseModel):
    status: Literal["ok", "degradado"]
    sistema: str
    versao: str
    ambiente: str
    banco: Literal["ok", "indisponivel"]
    ocr: bool  # leitura de PDFs digitalizados disponível (Tesseract + idioma português)
    horario: datetime


@router.get("/saude", summary="Situação da API e do banco de dados")
def verificar_saude(resposta: Response, sessao: Annotated[Session, Depends(obter_sessao)]) -> Saude:
    config = obter_configuracoes()
    banco_ok = banco_disponivel(sessao)
    if not banco_ok:
        resposta.status_code = status.HTTP_503_SERVICE_UNAVAILABLE
    return Saude(
        status="ok" if banco_ok else "degradado",
        sistema=config.nome_sistema,
        versao=__version__,
        ambiente=config.ambiente,
        banco="ok" if banco_ok else "indisponivel",
        ocr=ocr_disponivel(),
        horario=datetime.now(UTC),
    )
