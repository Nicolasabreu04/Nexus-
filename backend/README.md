# NEXUS NF — API (backend)

API em **Python + FastAPI** que substituirá a camada de serviços simulada do frontend
(`src/services/`). O banco é acessado pelo **SQLAlchemy 2**. Em desenvolvimento ele é um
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

Com a API no ar, acesse:

- http://localhost:8000/docs: documentação interativa, onde dá para testar cada rota pelo navegador.
- http://localhost:8000/api/saude: situação da API e do banco.

Para rodar o frontend e a API ao mesmo tempo, abra **dois terminais**: um com `npm run dev` e outro com `npm run api`.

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

**Quem fez a alteração (provisório):** até o login (etapa B6), o frontend informa o nome de
quem está operando no cabeçalho `X-Usuario`, que não é verificado. Na B6 o nome passa a vir
do usuário autenticado, sem mudar as rotas.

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
