"""Envio de e-mail (usado no "Esqueci a senha").

- Com SMTP configurado (SMTP_HOST etc. no .env): envia de verdade, com TLS.
- Sem SMTP: grava a mensagem como arquivo .eml em PASTA_EMAILS (padrão backend/emails),
  que abre no Outlook ou no Thunderbird. Serve para testar e demonstrar sem um
  servidor de e-mail.
"""

import logging
import secrets
import smtplib
import ssl
from datetime import datetime
from email.message import EmailMessage
from pathlib import Path

from app.core.config import obter_configuracoes

registro = logging.getLogger("nexus_nf")


def smtp_configurado() -> bool:
    return bool(obter_configuracoes().smtp_host)


def enviar_email(para: str, assunto: str, texto: str, html: str | None = None) -> Path | None:
    """Envia o e-mail. Sem SMTP, devolve o caminho do arquivo .eml gravado."""
    config = obter_configuracoes()
    mensagem = EmailMessage()
    mensagem["From"] = config.smtp_remetente
    mensagem["To"] = para
    mensagem["Subject"] = assunto
    mensagem.set_content(texto)
    if html:
        mensagem.add_alternative(html, subtype="html")

    if not smtp_configurado():
        pasta = config.pasta_emails
        pasta.mkdir(parents=True, exist_ok=True)
        # Sufixo aleatório: dois e-mails no mesmo segundo não sobrescrevem um ao outro.
        nome = f"{datetime.now(config.fuso):%Y-%m-%d_%Hh%Mm%Ss}_{para.replace('@', '_em_')}_{secrets.token_hex(3)}"
        arquivo = pasta / f"{nome}.eml"
        arquivo.write_bytes(bytes(mensagem))
        registro.warning("SMTP não configurado: e-mail para %s gravado em %s", para, arquivo)
        return arquivo

    contexto = ssl.create_default_context()
    with smtplib.SMTP(config.smtp_host, config.smtp_porta, timeout=20) as servidor:
        if config.smtp_tls:
            servidor.starttls(context=contexto)
        if config.smtp_usuario:
            servidor.login(config.smtp_usuario, config.smtp_senha or "")
        servidor.send_message(mensagem)
    return None
