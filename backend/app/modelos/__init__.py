"""Tabelas do banco. Importar este pacote registra todas elas em ``Base.metadata``."""

from app.modelos.filial import Filial
from app.modelos.fornecedor import Fornecedor
from app.modelos.nomenclatura import ModeloNomenclatura

__all__ = ["Filial", "Fornecedor", "ModeloNomenclatura"]
