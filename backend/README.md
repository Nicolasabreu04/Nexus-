# NEXUS NF — API (backend)

API em **Python + FastAPI** usada pelo frontend no **modo servidor** (`npm run dev:api`).
Ela tem as mesmas regras da camada simulada do modo offline (`src/services/`). O banco é acessado pelo **SQLAlchemy 2**. Em desenvolvimento ele é um
arquivo SQLite, sem instalar nada. Em produção ele passa a ser PostgreSQL trocando
apenas a variável `DATABASE_URL`.

## Pré-requisitos

- Python 3.12 ou superior (testado com 3.13).

## Primeira configuração (uma vez só)

Dentro da pasta `backend`, no PowerShell:

```powershell
python -m venv .venv                                  # cria o ambiente virtual
.venv\Scripts\python.exe -m pip install -r requirements-dev.txt
copy .env.example .env                                # opcional: os padrões já funcionam
```

> O **ambiente virtual** (`.venv`) é uma pasta com um Python só deste projeto. As
> bibliotecas ficam ali dentro, sem se misturar com outros projetos do computador. Ele não
> vai para o Git: quem clonar o projeto roda os dois comandos acima.

## Como executar

| Comando (na pasta `nexus-nf` ou na pasta acima dela) | O que faz |
| --- | --- |
| `npm run api` | Sobe a API em http://localhost:8000. Ela reinicia sozinha ao salvar um arquivo. |
| `npm run api:test` | Roda os testes automatizados (pytest). |
| `npm run api:lint` | Verifica estilo e erros comuns do código (ruff). |
| `npm run api:banco` | Mostra no terminal o que está gravado: usuários, notas, histórico e arquivos guardados |
| `npm run api:zerar` | Recomeça do zero: faz backup e apaga banco, arquivos e e-mails. Só com a API desligada |
| `npm run api:ocr` | Confere o OCR e baixa o idioma português do Tesseract, se faltar |
| `npm run api:backup` | Gera um ZIP com o banco e todos os arquivos renomeados em `backend/backups/`. Pode rodar com a API ligada. Ver [Instalação e manutenção](../docs/IMPLANTACAO.md) |

Com a API no ar, acesse:

- http://localhost:8000/docs: documentação interativa, onde dá para testar cada rota pelo navegador.
  Clique em **Authorize**, preencha *username* (e-mail) e *password* (senha) e use **Execute**
  em qualquer rota. O login continua valendo ao recarregar a página.
- http://localhost:8000/api/saude: situação da API e do banco.

Para usar o sistema completo, abra **dois terminais**: um com `npm run api` e outro com `npm run dev:api`.

## Login e perfis

Sem login, só respondem `GET /api/saude` e `POST /api/auth/login`. O login devolve um
**token**, que vai em todas as outras chamadas no cabeçalho `Authorization: Bearer <token>`.
No `/docs`, faça o login em **Login → POST /api/auth/login**, copie o `token`, clique em
**Authorize** (cadeado, no topo) e cole.

| Perfil | Pode |
| --- | --- |
| **administrador** | Tudo, inclusive cadastrar e alterar filiais e fornecedores (com o **contrato**), mudar o layout de renomeação e gerenciar usuários |
| **administrativo** | Registrar notas e lotes, ler documentos, conferir, classificar, baixar ZIPs e consultar tudo |

**Usuários de demonstração.** São criados só com `DADOS_DEMONSTRATIVOS=true` e são fictícios:

| E-mail | Senha | Perfil |
| --- | --- | --- |
| `admin@nexus-nf.local` | `nexus-admin-2026` | administrador |
| `mariana.costa@nexus-nf.local` | `nexus-2026` | administrativo |

**Uso real.** Coloque `DADOS_DEMONSTRATIVOS=false` e defina `ADMIN_EMAIL` e `ADMIN_SENHA` no
`.env` antes de subir a API pela primeira vez. Esse administrador troca a senha no primeiro
acesso e cadastra os demais usuários.

**Segurança:**
- **Senhas.** São guardadas com `scrypt` e um sal aleatório por senha. Precisam ter 8 ou mais
  caracteres, com letras e números.
- **Token.** O banco guarda só o hash SHA-256 do token. Quem lê o banco não consegue entrar
  no sistema.
- **Login errado.** A mensagem é sempre "E-mail ou senha incorretos.", que não revela se o
  e-mail existe. Após 5 erros seguidos, a conta fica bloqueada por 15 minutos.
- **Validade da sessão.** A sessão vale 10 horas. Sair do sistema, desativar o usuário ou
  redefinir a senha corta o acesso na hora.
- **Troca de senha.** Ao trocar a própria senha, as sessões abertas em outros computadores
  são encerradas. Uma senha definida pelo administrador obriga a troca no próximo acesso.
- **Administrador.** O sistema nunca fica sem um administrador ativo, e ninguém desativa o
  próprio usuário.
- **Responsável.** Quem aparece como responsável nos documentos e no histórico é sempre o
  usuário logado, e não um nome enviado pela tela.

## Rotas disponíveis

| Método e caminho | O que faz |
| --- | --- |
| `GET /api/saude` | Situação da API e do banco |
| `GET /api/filiais` (`?ativas=true`) | Lista as filiais com o uso em documentos |
| `GET /api/filiais/{id}` | Consulta uma filial |
| `POST /api/filiais` | Cadastra uma filial (201). Retorna 409 se a sigla ou o CNPJ já existirem |
| `PUT /api/filiais/{id}` | Edita. A sigla fica travada se já houver documentos com ela |
| `PATCH /api/filiais/{id}/status` | Ativa ou desativa (`{"ativa": false}`) |
| `GET/POST /api/fornecedores`, `GET/PUT /api/fornecedores/{id}`, `PATCH /api/fornecedores/{id}/status` | O mesmo para fornecedores. O nome padronizado é único e fica travado quando há documentos |
| `GET /api/configuracoes/nomenclatura` | Layout da renomeação vigente, com a descrição e um nome de exemplo |
| `PUT /api/configuracoes/nomenclatura` | Salva um layout novo e cria a próxima versão. Um layout idêntico ao atual não gera versão |
| `GET /api/configuracoes/nomenclatura/versoes` | Histórico de todas as versões do layout |
| `GET /api/configuracoes/nomenclatura/opcoes` | Partes, separadores e formatos de data disponíveis para o editor |
| `POST /api/nomenclatura/previa` | Monta o nome a partir dos dados da nota. Aceita um `layout` para testar antes de salvar |
| `GET /api/dominios` | Departamentos, tipos de referência, formas de pagamento e UFs |
| `GET /api/documentos` | Lista com os mesmos filtros da tela (`q`, `filial`, `status=pendente,em_conferencia`, `periodo`, `vencimento=proximo`, `ordem`…) e paginação (`pagina`, `porPagina`) |
| `POST /api/documentos` | Registra uma nota conferida: `arquivo` (PDF/XML) e `dados` (JSON) em multipart. O arquivo é renomeado e guardado em `DOCUMENTOS/{ÁREA}/{FILIAL}/` |
| `GET /api/documentos/{id}` · `/arquivo` · `/historico` | Consulta o documento, baixa o arquivo renomeado e mostra a linha do tempo |
| `POST /api/documentos/{id}/enviar-conferencia` · `/inconsistencia` · `/classificar` | Ciclo de vida. Classificar renomeia e move o arquivo para a pasta certa |
| `GET /api/documentos/pendencias` | Quantos documentos exigem ação (contador do menu) |
| `POST /api/documentos/zip` | ZIP com os arquivos renomeados dos documentos escolhidos (`{"ids": [...]}`) |
| `POST /api/lotes` | **Várias notas de uma vez:** `arquivos` (vários) e `dados` (lista JSON na mesma ordem). Cada nota é aceita ou recusada de forma independente |
| `GET /api/lotes/{id}` · `/zip` | Consulta o lote e baixa o ZIP (`?estrutura=pastas`, o padrão, ou `?estrutura=plana`) |
| `GET /api/historico` | Eventos de processamento, com filtros, paginação e resumo |
| `GET /api/filiais/{id}/uso` · `/api/fornecedores/{id}/uso` · `/api/fornecedores/sem-cadastro` | Uso dos cadastros nos documentos |

### Visão Geral e notificações

- **Painel.** É calculado na hora a partir dos documentos: registrar uma nota já muda os
  números.
- **Recebidas e processadas.** Os números do mês atual são comparados com o **mesmo
  intervalo do mês anterior**, por exemplo de 1 a 28/11 contra 1 a 28/10. Assim a comparação
  é justa no meio do mês.
- **Pendentes e vencimento próximo.** São comparados com a situação de **7 dias atrás**,
  reconstruída pelas datas de recebimento e de processamento. Não são números de exemplo.
- **Notificações.** São as mesmas regras da tela:
  - uma notificação com o total de notas aguardando conferência;
  - uma por nota com inconsistência;
  - uma por nota que vence nos próximos 3 dias.
- **Leitura das notificações.** Fica guardada **por usuário**: o que um leu continua novo
  para o outro. Se a situação muda (por exemplo, chega mais uma nota para conferir), a
  notificação volta a aparecer como não lida.

### Leitura automática (`POST /api/documentos/leitura` e `POST /api/lotes/leitura`)

O servidor lê o arquivo e devolve uma **sugestão** de preenchimento, sem gravar nada. O
usuário confere e só então registra.

1. **Lê o arquivo.**
   - **XML** (NF-e, NFC-e, NF3e, NFS-e): dados exatos, lidos com `defusedxml`, que recusa XML malicioso.
   - **PDF**: dados localizados pelos rótulos do DANFE no texto extraído pelo `pypdf`. Por isso a leitura é aproximada.
2. **Identifica os cadastros.** O fornecedor é encontrado pelo CNPJ do emitente ou, sem ele,
   pelo nome. A filial é encontrada pelo CNPJ do destinatário.
3. **Completa com o histórico do mesmo fornecedor** o que a nota não traz:
   - departamento: o mais frequente;
   - referência e pagamento: os da nota mais recente;
   - filial: só se as últimas 5 notas foram para a mesma.
4. **Explica e avisa.** A resposta também traz:
   - `origens`: de onde veio cada campo (`documento` ou `historico`);
   - `previa`: o nome que o arquivo terá;
   - `duplicidade`: se a nota já foi registrada ou se aparece repetida no mesmo lote.

As regras são as mesmas do frontend (`src/utils/leitura`), e os testes repetem os mesmos casos.

**Fluxo do lote:**
1. `POST /api/lotes/leitura` lê todos os arquivos e devolve a lista para conferência.
2. `POST /api/lotes` registra as notas conferidas.
3. `GET /api/lotes/{id}/zip` baixa os arquivos renomeados.

**PDF digitalizado (imagem):** sem texto selecionável, a API recorre ao **OCR**. As páginas
viram imagem (`pypdfium2`), e o programa **Tesseract** reconhece o texto em português. Depois,
o texto passa pelas mesmas regras de leitura do DANFE. A resposta traz `lidoPorOcr: true` e um
aviso para conferir com atenção. Sem o Tesseract, a resposta pede preenchimento manual.
Instalação: `winget install --id UB-Mannheim.TesseractOCR` e `npm run api:ocr`. Exemplo para
teste: `exemplos/danfe-digitalizado.pdf`. No modo servidor, a tela usa o OCR sozinha quando o
PDF não tem texto.

### Arquivos e ZIP

- **Armazenamento.** As notas ficam em `PASTA_ARQUIVOS` (padrão `backend/armazenamento/`),
  já renomeadas, na estrutura `DOCUMENTOS/{ÁREA}/{FILIAL}/`. O banco guarda só o caminho
  relativo, então a pasta pode ir para outro disco ou servidor mudando apenas a configuração.
- **Validação do arquivo.** Só entram PDF ou XML de até 10 MB (`TAMANHO_MAXIMO_ARQUIVO_MB`).
  O conteúdo também é conferido: um arquivo qualquer renomeado para `.pdf` é recusado.
- **Arquivo repetido.** O mesmo arquivo não entra duas vezes, mesmo com outro nome. Isso é
  verificado pela "impressão digital" (hash SHA-256) do conteúdo.
- **O ZIP traz um `indice.csv`**, que abre direto no Excel, com nome original, nome novo,
  NF, fornecedor, filial, vencimento e status de cada nota.
- **Documentos demonstrativos não têm arquivo físico.** Eles aparecem com
  `arquivoDisponivel: false` e, no índice do ZIP, como "Sem arquivo".
- **Para usar só com dados reais**, defina `DADOS_DEMONSTRATIVOS=false` no `.env` antes de
  subir a API pela primeira vez. Se ela já tiver subido, apague `dados/` e `armazenamento/`.
- **Datas e horas** são gravadas em UTC e voltam com fuso (`…Z`). "Hoje", "este mês" e
  "vence em 7 dias" seguem o fuso da empresa (`FUSO_HORARIO`, padrão `America/Sao_Paulo`).

| `GET /api/dashboard/resumo` | Visão Geral: indicadores com comparativo, gráfico dos últimos 6 meses, departamentos, pendências e atividades recentes |
| `GET /api/notificacoes` · `POST /api/notificacoes/lidas` · `POST /api/notificacoes/lidas/todas` | Notificações calculadas a partir dos documentos, com leitura guardada por usuário |
| `GET /api/auth/situacao` · `POST /api/auth/primeiro-acesso` | Primeiro uso: com o banco sem usuários, cria a conta do administrador e já entra. Depois disso, fica bloqueada |
| `POST /api/auth/esqueci-senha` · `GET/POST /api/auth/redefinir-senha` | "Esqueci a senha": envia um link por e-mail, válido por 30 minutos e uma única vez. A resposta não revela se o e-mail existe; limite de 3 pedidos por hora |
| `POST /api/auth/login` · `GET /api/auth/eu` · `POST /api/auth/logout` · `PUT /api/auth/senha` | Login, usuário logado, saída e troca da própria senha |
| `GET/POST /api/usuarios` · `PUT /api/usuarios/{id}` · `PATCH /api/usuarios/{id}/status` | Cadastro de usuários (somente administrador) |

**Mesmos nomes do frontend:** a regra de nomenclatura do Python (`app/regras/nomenclatura.py`)
reproduz a do frontend (`src/utils/nomenclatura.js`). Os testes repetem os mesmos casos, e uma
comparação automática de 400 combinações de layout deu 0 diferenças.

## Banco de dados e migrações

- **Migração** é um arquivo em `migracoes/versions/` que descreve uma mudança na estrutura
  do banco, como criar uma tabela ou uma coluna. Com as migrações, o banco de qualquer
  computador, inclusive o de produção, chega à mesma estrutura sem perder dados.
- **Em desenvolvimento, a API prepara o banco sozinha.** Ao subir, ela aplica as migrações
  pendentes e, se o banco estiver vazio, insere os dados demonstrativos. São as mesmas 5
  filiais e 7 fornecedores do frontend, todos **sem CNPJ**.
- **Para recomeçar do zero**, pare a API, apague a pasta `dados/` e suba a API de novo.
- **Para comandos manuais**, use o Alembic na pasta `backend`:
  - `.venv\Scripts\alembic.exe current`: mostra a versão atual do banco;
  - `.venv\Scripts\alembic.exe upgrade head`: aplica as migrações pendentes.
- **Um teste garante que modelos e migrações estão em sincronia.** Se alguém mudar uma
  tabela no código e esquecer a migração, `test_migracoes_e_modelos_estao_sincronizados`
  falha.

## Estrutura

```
backend/
├── app/
│   ├── main.py            # cria a aplicação: CORS, erros, rotas e preparo do banco
│   ├── core/              # configurações e formato único de erro {mensagem, campo}
│   ├── db/                # conexão, migrações automáticas e dados demonstrativos
│   ├── modelos/           # tabelas do banco (SQLAlchemy)
│   ├── esquemas/          # formato do JSON de entrada e saída (Pydantic, em camelCase)
│   ├── regras/            # regras puras, iguais às do frontend (CNPJ, UFs)
│   ├── servicos/          # regras de negócio que usam o banco (unicidade, travas, status)
│   └── api/
│       ├── router.py      # reúne as rotas sob o prefixo /api
│       └── rotas/         # um arquivo por assunto (saude, filiais, fornecedores…)
├── migracoes/             # migrações do Alembic
└── tests/                 # testes com banco SQLite em memória, recriado pelas migrações
```

As camadas seguem a mesma ideia do frontend:
- a **rota** só recebe a requisição HTTP e devolve a resposta;
- o **serviço** aplica as regras;
- o **modelo** guarda os dados.

As regras de validação e as mensagens são as mesmas do formulário do frontend. Os nomes
dos campos no JSON também (`nomePadronizado`, `totalDocumentos`…).

## Decisões

- **Formato de erro igual ao do frontend.** Toda resposta de erro tem o formato
  `{"mensagem": "...", "campo": "sigla"}`, como o `ErroDeNegocio` da camada simulada.
  Assim, os formulários continuam mostrando o erro no campo certo sem adaptação.
- **Status HTTP por tipo de erro:**
  - 409: conflito com um registro existente (sigla, CNPJ, nota duplicada);
  - 422: regra de negócio ou dado inválido;
  - 404: registro não encontrado.
- **Versões fixas.** Todas as dependências, inclusive as indiretas, têm versão fixa. Só
  entram versões publicadas há pelo menos duas semanas.
- **Caminhos independentes do terminal.** O banco SQLite e a pasta de arquivos são
  resolvidos a partir da pasta `backend`, qualquer que seja a pasta de onde o comando
  foi executado.
