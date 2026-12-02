# NEXUS NF — Instalação e manutenção na empresa

Guia para instalar o NEXUS NF num computador ou servidor Windows da empresa e mantê-lo
funcionando. Comandos para o **PowerShell**.

## 1. Como o sistema é montado

```
Navegador ──► Frontend (React, porta 5173) ──/api──► API (FastAPI, porta 8000) ──► Banco de dados
                                                          │
                                                          └──► Pasta de arquivos (notas renomeadas)
```

- **Frontend:** as telas. O Vite repassa as chamadas `/api` para a API.
- **API:** as regras, o login, a leitura das notas e a gravação dos arquivos.
- **Banco:** SQLite, um arquivo em `backend/dados/`. Para muitos usuários ao mesmo tempo,
  dá para usar PostgreSQL (seção 7).
- **Arquivos:** as notas já renomeadas, em `backend/armazenamento/DOCUMENTOS/{ÁREA}/{FILIAL}/`.

## 2. Programas necessários

| Programa | Versão | Como instalar |
| --- | --- | --- |
| Node.js | 22.13 ou superior | https://nodejs.org (versão LTS) |
| Python | 3.12 ou superior | `winget install Python.Python.3.13 --scope user` |
| Git | qualquer | `winget install Git.Git` (para baixar e atualizar o projeto) |
| Tesseract (OCR) | 5.x, opcional | `winget install --id UB-Mannheim.TesseractOCR` e depois `npm run api:ocr` (baixa o idioma português) |

## 3. Primeira instalação

```powershell
# 1. Baixar o projeto
git clone <endereço do repositório> nexus-nf
cd nexus-nf

# 2. Frontend
npm install

# 3. Backend (ambiente virtual com as bibliotecas do Python)
cd backend
python -m venv .venv
.venv\Scripts\python.exe -m pip install -r requirements.txt
copy .env.example .env
cd ..
```

## 4. Configurar o uso real (arquivo `backend/.env`)

Antes de subir a API **pela primeira vez**, abra `backend/.env` no Bloco de Notas e ajuste:

```ini
AMBIENTE=producao
DADOS_DEMONSTRATIVOS=false          # sem notas, filiais e usuários de exemplo
ADMIN_EMAIL=seu.email@empresa.com.br
ADMIN_SENHA=troque-esta-senha-1     # 8+ caracteres, letras e números; trocada no 1º acesso
FUSO_HORARIO=America/Sao_Paulo      # define "hoje" nos filtros e vencimentos
PASTA_ARQUIVOS=./armazenamento      # pode ser outro disco, ex.: D:/NEXUS-NF/arquivos
CORS_ORIGENS=http://localhost:5173
```

Ao subir pela primeira vez, a API cria o banco vazio. Há duas formas de criar o
administrador:
- **pela tela:** abra o sistema e preencha **"Bem-vindo ao NEXUS NF"** (primeiro acesso).
  Essa opção só aparece enquanto não existe nenhum usuário, e não precisa de `ADMIN_EMAIL`
  nem de `ADMIN_SENHA`;
- **pelo `.env`:** preencha `ADMIN_EMAIL` e `ADMIN_SENHA`, e o administrador é criado ao
  subir a API.

Depois disso, o administrador cadastra as filiais, os fornecedores (com CNPJ e contrato) e os
usuários pela própria tela.

> **Atenção:** com `DADOS_DEMONSTRATIVOS=true` (o padrão), o sistema cria usuários de
> demonstração com senhas conhecidas. Não use esse modo com dados reais.

### "Esqueci a senha" por e-mail

Para enviar o link de redefinição de verdade, configure o servidor de e-mail da empresa no
`.env`. O exemplo abaixo é do Microsoft 365; para o Gmail Workspace, use `smtp.gmail.com`.

```ini
URL_SISTEMA=http://192.168.0.10:5173        # endereço que as pessoas usam para abrir o sistema
SMTP_HOST=smtp.office365.com
SMTP_PORTA=587
SMTP_USUARIO=nexus-nf@empresa.com.br
SMTP_SENHA=senha-da-conta-de-e-mail
SMTP_REMETENTE=NEXUS NF <nexus-nf@empresa.com.br>
```

Sem `SMTP_HOST`, nada é enviado: cada e-mail vira um arquivo `.eml` em `backend/emails/`, que
abre no Outlook. Isso é útil para testar. Nesse caso, o administrador também pode redefinir
senhas pela tela **Usuários**.

### OCR (PDFs escaneados)

1. Instale o Tesseract: `winget install --id UB-Mannheim.TesseractOCR`.
2. Rode `npm run api:ocr`. Ele baixa o idioma português e confere se está tudo certo; o
   resultado esperado é `OCR: disponível`.
3. Confirme em **Configurações → Informações do sistema → OCR de PDFs digitalizados**.

Sem o Tesseract, o sistema funciona normalmente; só os PDFs escaneados precisam ser
preenchidos à mão.

## 5. Ligar o sistema

São dois programas, cada um no seu terminal, e os dois precisam ficar abertos:

```powershell
npm run api        # terminal 1: a API (http://localhost:8000/docs)
npm run dev:api    # terminal 2: as telas (http://localhost:5173)
```

**Para outros computadores da rede acessarem:**
- rode as telas com `npx vite --mode api --host` e acesse pelo endereço do computador,
  por exemplo `http://192.168.0.10:5173`;
- libere a porta 5173 no Firewall do Windows.

A API não precisa ficar exposta na rede, porque as telas falam com ela pelo próprio
computador.

## 6. Backup (faça com frequência)

```powershell
npm run api:backup
```

- **O que gera:** um ZIP em `backend/backups/` com o **banco** e **todos os arquivos
  renomeados**, chamado `nexus-nf_backup_AAAA-MM-DD_HHhMM.zip`.
- **Pode rodar com o sistema ligado.**
- **Guarde uma cópia fora do computador**, por exemplo num servidor de arquivos ou na nuvem
  da empresa.
- **Para automatizar**, use o Agendador de Tarefas do Windows. Crie uma tarefa diária que
  rode `npm run api:backup` na pasta do projeto.

**Para restaurar:**
1. Pare os dois terminais.
2. Copie `banco/nexus-nf.db` de dentro do ZIP para `backend/dados/`.
3. Copie o conteúdo de `armazenamento/` para a pasta de arquivos.
4. Ligue o sistema de novo.

### Recomeçar do zero e conferir o banco

```powershell
npm run api:zerar   # com a API DESLIGADA: faz backup e apaga banco, arquivos e e-mails
npm run api:banco   # mostra usuários, notas, histórico e arquivos guardados (pode rodar com a API ligada)
```

Para ver as tabelas com mais detalhe, instale o **DB Browser for SQLite**
(`winget install DBBrowserForSQLite.DBBrowserForSQLite`) e abra `backend/dados/nexus-nf.db`.

## 7. PostgreSQL (opcional, para muitos usuários)

1. Instale o PostgreSQL e crie um banco `nexus_nf`.
2. Instale o driver do Python: `backend\.venv\Scripts\python.exe -m pip install "psycopg[binary]"`.
3. No `.env`, troque a linha do banco:
   `DATABASE_URL=postgresql+psycopg://usuario:senha@localhost:5432/nexus_nf`.
4. Ligue a API. As tabelas são criadas pelas migrações.

Com PostgreSQL, o backup do banco é feito com a ferramenta do próprio PostgreSQL
(`pg_dump`). O `npm run api:backup` continua guardando os arquivos.

## 8. Atualizar para uma versão nova

```powershell
npm run api:backup                      # sempre antes de atualizar
git pull
npm install
backend\.venv\Scripts\python.exe -m pip install -r backend\requirements.txt
```

Ao ligar, a API aplica sozinha as mudanças de estrutura do banco (migrações), sem perder
dados.

## 9. Problemas comuns

| Sintoma | Causa provável e solução |
| --- | --- |
| `npm error ENOENT … package.json` | O terminal está na pasta errada. Rode `cd nexus-nf` (ou rode da pasta de cima, que tem atalhos) |
| A tela diz "Não foi possível falar com o servidor" | A API não está ligada. Abra outro terminal e rode `npm run api` |
| `address already in use` / porta em uso | Já existe uma API ligada. Feche o outro terminal, ou encerre o processo que ocupa a porta |
| "Nenhum usuário cadastrado" no terminal da API | `DADOS_DEMONSTRATIVOS=false` sem `ADMIN_EMAIL` e `ADMIN_SENHA` no `.env` |
| Conta bloqueada | 5 senhas erradas seguidas: espere 15 minutos, ou peça ao administrador para redefinir a senha |
| PDF escaneado não é lido | Rode `npm run api:ocr` e veja a situação do OCR. Se o Tesseract não estiver instalado, siga a seção 4 (OCR). O OCR só funciona no modo servidor |
| E-mail de "esqueci a senha" não chega | Sem `SMTP_HOST`, ele fica em `backend/emails/`. Com SMTP, confira usuário, senha e porta no `.env` e veja a mensagem de erro no terminal da API |

## 10. Conferência rápida da instalação

```powershell
npm run api:test   # testes do backend (devem passar todos)
npm test           # testes do frontend
```

Com a API ligada, http://localhost:8000/api/saude deve responder `"status": "ok"`.
