from datetime import timedelta

import pytest

from app.core.seguranca import gerar_hash_senha, hash_token, verificar_senha
from app.db.dados_demo import SENHA_DEMO_ADMINISTRADOR, SENHA_DEMO_ADMINISTRATIVO
from app.modelos import SessaoUsuario, Usuario
from app.modelos.comum import agora
from tests.auxiliares import enviar

ADMIN = {"email": "admin@nexus-nf.local", "senha": SENHA_DEMO_ADMINISTRADOR}
MARIANA = {
    "email": "Mariana.Costa@nexus-nf.local",
    "senha": SENHA_DEMO_ADMINISTRATIVO,
}  # e-mail sem diferenciar maiúsculas


def entrar(cliente, credenciais):
    return cliente.post("/api/auth/login", json=credenciais)


def com_token(token):
    return {"Authorization": f"Bearer {token}"}


# ---------- Senhas ----------


def test_senha_guardada_com_sal_e_scrypt():
    a, b = gerar_hash_senha("segredo123"), gerar_hash_senha("segredo123")
    assert a != b  # sal diferente para cada senha
    assert a.startswith("scrypt$") and "segredo123" not in a
    assert verificar_senha("segredo123", a)
    assert not verificar_senha("segredo124", a)
    assert not verificar_senha("x", "lixo")


# ---------- Login ----------


def test_login_devolve_token_e_usuario(cliente_anonimo, sessao):
    r = entrar(cliente_anonimo, MARIANA)
    assert r.status_code == 200
    corpo = r.json()
    assert corpo["tipo"] == "Bearer"
    assert corpo["usuario"]["nome"] == "Mariana Costa"
    assert corpo["usuario"]["perfil"] == "administrativo"
    assert "senhaHash" not in corpo["usuario"]

    eu = cliente_anonimo.get("/api/auth/eu", headers=com_token(corpo["token"])).json()
    assert eu["email"] == "mariana.costa@nexus-nf.local"
    assert eu["ultimoAcessoEm"] is not None
    # O banco guarda só o hash do token, nunca o token.
    assert sessao.get(SessaoUsuario, hash_token(corpo["token"])) is not None
    assert sessao.get(SessaoUsuario, corpo["token"]) is None


def test_mensagem_generica_para_email_ou_senha_errados(cliente_anonimo):
    for credenciais in ({**ADMIN, "senha": "errada123"}, {"email": "ninguem@nexus-nf.local", "senha": "qualquer1"}):
        r = entrar(cliente_anonimo, credenciais)
        assert r.status_code == 401
        assert r.json()["mensagem"] == "E-mail ou senha incorretos."
        assert r.headers["www-authenticate"] == "Bearer"


def test_bloqueia_apos_5_senhas_erradas(cliente_anonimo, sessao):
    for _ in range(5):
        assert entrar(cliente_anonimo, {**ADMIN, "senha": "errada123"}).status_code == 401
    r = entrar(cliente_anonimo, ADMIN)  # mesmo com a senha certa
    assert r.status_code == 429
    assert "Tente de novo em 15 minuto(s)" in r.json()["mensagem"]

    admin = sessao.get(Usuario, "usr-admin")
    admin.bloqueado_ate = agora() - timedelta(seconds=1)  # o tempo do bloqueio passou
    sessao.commit()
    assert entrar(cliente_anonimo, ADMIN).status_code == 200


def test_sem_login_so_saude_e_login_respondem(cliente_anonimo):
    assert cliente_anonimo.get("/api/saude").status_code == 200
    for rota in (
        "/api/documentos",
        "/api/filiais",
        "/api/historico",
        "/api/configuracoes/nomenclatura",
        "/api/auth/eu",
    ):
        r = cliente_anonimo.get(rota)
        assert r.status_code == 401, rota
        assert r.json()["mensagem"] == "Faça login para continuar."
    assert cliente_anonimo.get("/api/filiais", headers=com_token("token-inventado")).status_code == 401


def test_logout_encerra_a_sessao(cliente_anonimo):
    token = entrar(cliente_anonimo, MARIANA).json()["token"]
    assert cliente_anonimo.post("/api/auth/logout", headers=com_token(token)).status_code == 204
    r = cliente_anonimo.get("/api/auth/eu", headers=com_token(token))
    assert (r.status_code, r.json()["mensagem"]) == (401, "Sua sessão expirou. Faça login novamente.")


def test_sessao_vencida(cliente_anonimo, sessao):
    token = entrar(cliente_anonimo, MARIANA).json()["token"]
    sessao.get(SessaoUsuario, hash_token(token)).expira_em = agora() - timedelta(minutes=1)
    sessao.commit()
    assert cliente_anonimo.get("/api/auth/eu", headers=com_token(token)).status_code == 401


# ---------- Perfis ----------


@pytest.mark.parametrize(
    ("metodo", "rota", "corpo"),
    [
        ("post", "/api/filiais", {"nome": "Fortaleza", "sigla": "FOR", "cidade": "Fortaleza", "uf": "CE"}),
        ("post", "/api/fornecedores", {"nome": "Novo", "nomePadronizado": "NOVO", "numeroContrato": "1"}),
        ("patch", "/api/fornecedores/for-enel/status", {"ativo": False}),
        (
            "put",
            "/api/configuracoes/nomenclatura",
            {"segmentos": ["numeroNf", "fornecedor"], "separador": "-", "formatoVencimento": "AAAAMMDD"},
        ),
        ("get", "/api/usuarios", None),
    ],
)
def test_administrativo_nao_altera_cadastros_layout_nem_usuarios(cliente_administrativo, metodo, rota, corpo):
    r = getattr(cliente_administrativo, metodo)(rota, **({"json": corpo} if corpo else {}))
    assert r.status_code == 403
    assert r.json()["mensagem"] == "Somente o administrador pode fazer esta alteração."


def test_administrativo_trabalha_com_as_notas(cliente_administrativo):
    assert cliente_administrativo.get("/api/filiais").status_code == 200  # consulta pode
    doc = enviar(cliente_administrativo)
    assert doc.status_code == 201
    assert doc.json()["responsavel"] == "Mariana Costa"  # quem está logado, sem depender da tela
    pendente = cliente_administrativo.get("/api/documentos?status=pendente&porPagina=1").json()["itens"][0]
    r = cliente_administrativo.post(f"/api/documentos/{pendente['id']}/enviar-conferencia")
    assert r.status_code == 200


# ---------- Troca de senha ----------


def test_troca_a_propria_senha_e_desconecta_os_outros_computadores(cliente_anonimo):
    outro_computador = entrar(cliente_anonimo, MARIANA).json()["token"]
    este = entrar(cliente_anonimo, MARIANA).json()["token"]
    url = "/api/auth/senha"

    r = cliente_anonimo.put(url, json={"senhaAtual": "errada", "novaSenha": "nova-senha-1"}, headers=com_token(este))
    assert (r.status_code, r.json()["campo"]) == (422, "senhaAtual")
    r = cliente_anonimo.put(url, json={"senhaAtual": MARIANA["senha"], "novaSenha": "curta1"}, headers=com_token(este))
    assert r.json()["mensagem"] == "A senha precisa ter ao menos 8 caracteres."
    r = cliente_anonimo.put(
        url, json={"senhaAtual": MARIANA["senha"], "novaSenha": "semnumeros"}, headers=com_token(este)
    )
    assert r.json()["mensagem"] == "A senha precisa ter letras e números."

    r = cliente_anonimo.put(
        url, json={"senhaAtual": MARIANA["senha"], "novaSenha": "nova-senha-1"}, headers=com_token(este)
    )
    assert r.status_code == 204
    assert cliente_anonimo.get("/api/auth/eu", headers=com_token(este)).status_code == 200
    assert cliente_anonimo.get("/api/auth/eu", headers=com_token(outro_computador)).status_code == 401
    assert entrar(cliente_anonimo, {**MARIANA, "senha": "nova-senha-1"}).status_code == 200


# ---------- Cadastro de usuários (administrador) ----------

NOVO = {
    "nome": "João Souza",
    "email": "joao.souza@nexus-nf.local",
    "cargo": "Analista Fiscal",
    "perfil": "administrativo",
    "senhaInicial": "inicial-2026",
}


def test_administrador_cadastra_usuario_que_troca_a_senha_no_primeiro_acesso(cliente, cliente_anonimo):
    r = cliente.post("/api/usuarios", json=NOVO)
    assert r.status_code == 201
    assert r.json()["deveTrocarSenha"] is True

    login = entrar(cliente_anonimo, {"email": NOVO["email"], "senha": NOVO["senhaInicial"]}).json()
    assert login["usuario"]["deveTrocarSenha"] is True
    cliente_anonimo.put(
        "/api/auth/senha",
        json={"senhaAtual": NOVO["senhaInicial"], "novaSenha": "minha-senha-9"},
        headers=com_token(login["token"]),
    )
    assert cliente_anonimo.get("/api/auth/eu", headers=com_token(login["token"])).json()["deveTrocarSenha"] is False


def test_regras_do_cadastro_de_usuarios(cliente):
    cliente.post("/api/usuarios", json=NOVO)
    r = cliente.post("/api/usuarios", json={**NOVO, "email": "JOAO.SOUZA@nexus-nf.local"})
    assert (r.status_code, r.json()["campo"]) == (409, "email")
    r = cliente.post("/api/usuarios", json={**NOVO, "email": "sem-arroba"})
    assert (r.status_code, r.json()["campo"]) == (422, "email")
    r = cliente.post("/api/usuarios", json={**NOVO, "email": "x@nexus-nf.local", "senhaInicial": "123"})
    assert r.json()["campo"] == "senhaInicial"
    r = cliente.post("/api/usuarios", json={**NOVO, "email": "y@nexus-nf.local", "perfil": "gerente"})
    assert r.json()["campo"] == "perfil"


def test_sistema_nunca_fica_sem_administrador(cliente):
    r = cliente.put(
        "/api/usuarios/usr-admin",
        json={"nome": "Administrador NEXUS", "email": "admin@nexus-nf.local", "perfil": "administrativo"},
    )
    assert r.json()["mensagem"] == "O sistema precisa de ao menos um administrador ativo."
    r = cliente.patch("/api/usuarios/usr-admin/status", json={"ativo": False})
    assert r.json()["mensagem"] == "Você não pode desativar o próprio usuário."


def test_desativar_corta_o_acesso_na_hora(cliente, cliente_administrativo):
    assert cliente_administrativo.get("/api/auth/eu").status_code == 200
    assert cliente.patch("/api/usuarios/usr-demo/status", json={"ativo": False}).json()["ativo"] is False
    r = cliente_administrativo.get("/api/auth/eu")
    assert r.status_code == 401
    r = cliente_administrativo.post("/api/auth/login", json=MARIANA)
    assert r.json()["mensagem"] == "Este usuário está desativado. Procure o administrador do sistema."


def test_redefinir_senha_desbloqueia_e_pede_troca(cliente, cliente_anonimo, sessao):
    for _ in range(5):
        entrar(cliente_anonimo, {**MARIANA, "senha": "errada123"})
    r = cliente.put(
        "/api/usuarios/usr-demo",
        json={
            "nome": "Mariana Costa",
            "email": "mariana.costa@nexus-nf.local",
            "perfil": "administrativo",
            "novaSenha": "temporaria-1",
        },
    )
    assert r.json()["deveTrocarSenha"] is True
    assert entrar(cliente_anonimo, {**MARIANA, "senha": "temporaria-1"}).status_code == 200


def test_docs_tem_o_botao_authorize_com_email_e_senha(cliente_anonimo):
    esquema = cliente_anonimo.get("/openapi.json").json()
    fluxo = esquema["components"]["securitySchemes"]["OAuth2PasswordBearer"]["flows"]["password"]
    assert fluxo["tokenUrl"] == "/api/auth/token"

    # O botão Authorize envia um formulário com username (e-mail) e password.
    r = cliente_anonimo.post("/api/auth/token", data={"username": MARIANA["email"], "password": MARIANA["senha"]})
    assert r.json()["token_type"] == "bearer"
    eu = cliente_anonimo.get("/api/auth/eu", headers=com_token(r.json()["access_token"]))
    assert eu.json()["nome"] == "Mariana Costa"
    r = cliente_anonimo.post("/api/auth/token", data={"username": MARIANA["email"], "password": "errada123"})
    assert r.status_code == 401
