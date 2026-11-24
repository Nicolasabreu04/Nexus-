"""Reúne as rotas da API. Cada etapa do backend acrescenta seus módulos aqui."""

from fastapi import APIRouter

from app.api.rotas import dominios, filiais, fornecedores, nomenclatura, saude

api_router = APIRouter(prefix="/api")
api_router.include_router(saude.router)
api_router.include_router(dominios.router)
api_router.include_router(filiais.router)
api_router.include_router(fornecedores.router)
api_router.include_router(nomenclatura.router)
