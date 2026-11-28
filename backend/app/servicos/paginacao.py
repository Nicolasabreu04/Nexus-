"""Paginação das listagens (mesma ideia de ``src/utils/paginacao.js``)."""

from collections.abc import Callable
from math import ceil
from typing import Any

from pydantic import BaseModel
from sqlalchemy import Select, func, select
from sqlalchemy.orm import Session

from app.esquemas.documentos import Pagina


def paginar[T: BaseModel](
    sessao: Session, consulta: Select, pagina: int, por_pagina: int, converter: Callable[[Any], T]
) -> Pagina[T]:
    total = sessao.scalar(select(func.count()).select_from(consulta.order_by(None).subquery())) or 0
    total_paginas = max(1, ceil(total / por_pagina))
    pagina = min(max(1, pagina), total_paginas)  # página além do fim → última página
    itens = sessao.scalars(consulta.offset((pagina - 1) * por_pagina).limit(por_pagina))
    return Pagina(
        itens=[converter(item) for item in itens],
        total=total,
        pagina=pagina,
        por_pagina=por_pagina,
        total_paginas=total_paginas,
    )
