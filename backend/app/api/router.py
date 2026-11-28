"""Reúne as rotas da API.

Sem login, só respondem ``/api/saude`` e ``/api/auth/login``. Todas as demais exigem
o token de acesso; as que alteram cadastros, o layout ou usuários exigem o perfil
administrador (marcado em cada rota com ``SOMENTE_ADMINISTRADOR``).
"""

from fastapi import APIRouter, Depends

from app.api.dependencias import obter_usuario_atual
from app.api.rotas import (
    autenticacao,
    documentos,
    dominios,
    filiais,
    fornecedores,
    historico,
    lotes,
    nomenclatura,
    painel,
    saude,
    usuarios,
)

LOGADO = [Depends(obter_usuario_atual)]

api_router = APIRouter(prefix="/api")
api_router.include_router(saude.router)
api_router.include_router(autenticacao.router)
for modulo in (usuarios, dominios, painel, filiais, fornecedores, nomenclatura, documentos, lotes, historico):
    api_router.include_router(modulo.router, dependencies=LOGADO)
