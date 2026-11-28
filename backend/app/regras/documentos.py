"""Ciclo de vida do documento e operações do histórico (iguais a ``src/models``).

pendente ──► em_conferencia ──► processado
   │               │                ▲
   └──────►  inconsistente ─────────┘  (após correção)
"""

STATUS = {
    "processado": "Processado",
    "pendente": "Pendente",
    "em_conferencia": "Em conferência",
    "inconsistente": "Com inconsistência",
}

# Situações em que o documento ainda exige ação (conferir e classificar).
STATUS_EM_ABERTO = ("pendente", "em_conferencia", "inconsistente")

# Ação → status de onde ela pode partir.
TRANSICOES = {
    "enviar para conferência": ("pendente",),
    "registrar inconsistência": ("pendente", "em_conferencia"),
    "classificar": STATUS_EM_ABERTO,
}

OPERACOES = {
    "recebimento": "Recebimento do documento",
    "leitura_automatica": "Leitura automática",
    "validacao": "Validação dos dados",
    "envio_conferencia": "Enviado para conferência",
    "classificacao": "Classificação e renomeação",
}

RESULTADOS = {"sucesso": "Concluído", "pendente": "Aguardando", "falha": "Inconsistência"}

ORIGENS_DADOS = {"xml": "XML", "pdf": "PDF", "manual": "digitação"}

# Operações executadas automaticamente pelo sistema (sem usuário).
RESPONSAVEL_SISTEMA = "Sistema NEXUS NF"

EXTENSOES_ACEITAS = ("pdf", "xml")
