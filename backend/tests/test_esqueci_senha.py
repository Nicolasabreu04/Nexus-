"""Esqueci a senha: link por e-mail (gravado como .eml nos testes)."""

import re
from datetime import timedelta
from email import policy
from email.parser import BytesParser

from app.core.seguranca import hash_token
from app.db.dados_demo import SENHA_DEMO_ADMINISTRATIVO
from app.modelos import RedefinicaoSenha, Usuario
from app.modelos.comum import agora

EMAIL = "mariana.costa@nexus-nf.local"
RESPOSTA = "Se o e-mail estiver cadastrado, você receberá em instantes um link para criar uma senha nova."


def pedir(cliente, email=EMAIL):
    r = cliente.post("/api/auth/esqueci-senha", json={"email": email})
    assert r.status_code == 202
    return r.json()["mensagem"]


def emails(pasta):
    return sorted(pasta.glob("*.eml"))


def token_do_email(arquivo) -> str:
    mensagem = BytesParser(policy=policy.default).parsebytes(arquivo.read_bytes())
    texto = mensagem.get_body(preferencelist=("plain",)).get_content()
    return re.search(r"/redefinir-senha\?token=([\w-]+)", texto).group(1)


def test_fluxo_completo(cliente_anonimo, pasta_emails, sessao):
    assert pedir(cliente_anonimo) == RESPOSTA
    [arquivo] = emails(pasta_emails)
    mensagem = BytesParser(policy=policy.default).parsebytes(arquivo.read_bytes())
    assert mensagem["To"] == EMAIL
    assert mensagem["Subject"] == "NEXUS NF — redefinição de senha"
    token = token_do_email(arquivo)
    assert sessao.get(RedefinicaoSenha, hash_token(token)) is not None  # o banco guarda só o hash
    assert sessao.get(RedefinicaoSenha, token) is None

    assert cliente_anonimo.get(f"/api/auth/redefinir-senha?token={token}").json() == {"email": EMAIL}
    r = cliente_anonimo.post("/api/auth/redefinir-senha", json={"token": token, "novaSenha": "nova-senha-77"})
    assert r.status_code == 204

    assert cliente_anonimo.post("/api/auth/login", json={"email": EMAIL, "senha": "nova-senha-77"}).status_code == 200
    login_antigo = cliente_anonimo.post("/api/auth/login", json={"email": EMAIL, "senha": SENHA_DEMO_ADMINISTRATIVO})
    assert login_antigo.status_code == 401

    # O link é de uso único.
    r = cliente_anonimo.post("/api/auth/redefinir-senha", json={"token": token, "novaSenha": "outra-senha-88"})
    assert (r.status_code, r.json()["campo"]) == (422, "token")


def test_mesma_resposta_para_email_inexistente_ou_desativado(cliente_anonimo, pasta_emails, sessao):
    assert pedir(cliente_anonimo, "ninguem@nexus-nf.local") == RESPOSTA
    sessao.get(Usuario, "usr-demo").ativo = False
    sessao.commit()
    assert pedir(cliente_anonimo) == RESPOSTA
    assert emails(pasta_emails) == []  # nenhum e-mail sai, mas a resposta não revela isso


def test_link_expirado_ou_inventado(cliente_anonimo, pasta_emails, sessao):
    pedir(cliente_anonimo)
    token = token_do_email(emails(pasta_emails)[0])
    sessao.get(RedefinicaoSenha, hash_token(token)).expira_em = agora() - timedelta(minutes=1)
    sessao.commit()
    for t in (token, "token-inventado"):
        r = cliente_anonimo.get(f"/api/auth/redefinir-senha?token={t}")
        assert r.status_code == 422
        assert "inválido, já foi usado ou expirou" in r.json()["mensagem"]


def test_senha_fraca_nao_gasta_o_link(cliente_anonimo, pasta_emails):
    pedir(cliente_anonimo)
    token = token_do_email(emails(pasta_emails)[0])
    r = cliente_anonimo.post("/api/auth/redefinir-senha", json={"token": token, "novaSenha": "curta"})
    assert (r.status_code, r.json()["campo"]) == (422, "novaSenha")
    r = cliente_anonimo.post("/api/auth/redefinir-senha", json={"token": token, "novaSenha": "agora-sim-12"})
    assert r.status_code == 204


def test_limite_de_3_pedidos_por_hora(cliente_anonimo, pasta_emails):
    for _ in range(5):
        pedir(cliente_anonimo)
    assert len(emails(pasta_emails)) == 3


def test_redefinir_desbloqueia_desconecta_e_invalida_outros_links(cliente_anonimo, pasta_emails, sessao):
    sessao_aberta = cliente_anonimo.post(
        "/api/auth/login", json={"email": EMAIL, "senha": SENHA_DEMO_ADMINISTRATIVO}
    ).json()["token"]
    for _ in range(5):
        cliente_anonimo.post("/api/auth/login", json={"email": EMAIL, "senha": "errada123"})

    pedir(cliente_anonimo)
    pedir(cliente_anonimo)
    primeiro, segundo = (token_do_email(a) for a in emails(pasta_emails))
    r = cliente_anonimo.post("/api/auth/redefinir-senha", json={"token": segundo, "novaSenha": "nova-senha-77"})
    assert r.status_code == 204

    assert cliente_anonimo.post("/api/auth/login", json={"email": EMAIL, "senha": "nova-senha-77"}).status_code == 200
    assert cliente_anonimo.get("/api/auth/eu", headers={"Authorization": f"Bearer {sessao_aberta}"}).status_code == 401
    assert cliente_anonimo.get(f"/api/auth/redefinir-senha?token={primeiro}").status_code == 422
