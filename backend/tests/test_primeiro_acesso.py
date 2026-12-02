"""Primeiro acesso: com o banco sem usuários, a tela cria a conta do administrador."""

from sqlalchemy import delete

from app.modelos import Usuario

CONTA = {"nome": "Nicolas Abreu", "email": "Admin@Empresa.com.br", "cargo": "Analista", "senha": "minha-senha-1"}


def test_banco_vazio_permite_criar_o_administrador_uma_unica_vez(cliente_anonimo, sessao):
    assert cliente_anonimo.get("/api/auth/situacao").json() == {"precisaConfigurar": False}  # usuários de exemplo
    sessao.execute(delete(Usuario))
    sessao.commit()
    assert cliente_anonimo.get("/api/auth/situacao").json() == {"precisaConfigurar": True}

    r = cliente_anonimo.post("/api/auth/primeiro-acesso", json=CONTA)
    assert r.status_code == 201
    corpo = r.json()
    assert corpo["usuario"]["perfil"] == "administrador"
    assert corpo["usuario"]["email"] == "admin@empresa.com.br"
    assert corpo["usuario"]["deveTrocarSenha"] is False
    eu = cliente_anonimo.get("/api/auth/eu", headers={"Authorization": f"Bearer {corpo['token']}"})
    assert eu.json()["nome"] == "Nicolas Abreu"  # já entra logado

    # Depois da primeira conta, ninguém mais se cadastra sozinho.
    r = cliente_anonimo.post("/api/auth/primeiro-acesso", json={**CONTA, "email": "outro@empresa.com.br"})
    assert r.status_code == 409
    assert cliente_anonimo.get("/api/auth/situacao").json() == {"precisaConfigurar": False}


def test_primeiro_acesso_valida_os_dados(cliente_anonimo, sessao):
    sessao.execute(delete(Usuario))
    sessao.commit()
    r = cliente_anonimo.post("/api/auth/primeiro-acesso", json={**CONTA, "senha": "fraca"})
    assert (r.status_code, r.json()["campo"]) == (422, "senha")
    r = cliente_anonimo.post("/api/auth/primeiro-acesso", json={**CONTA, "email": "sem-arroba"})
    assert r.json()["campo"] == "email"
    assert cliente_anonimo.get("/api/auth/situacao").json() == {"precisaConfigurar": True}
