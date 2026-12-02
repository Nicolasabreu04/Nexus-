# NEXUS NF

Sistema web para **recebimento, classificação e renomeação padronizada de notas fiscais** de fornecedores.
Projeto de Trabalho de Conclusão de Curso (Ciência da Computação).

**Versão 1.2.** O projeto tem duas partes:
- **Frontend:** React + Vite, nesta pasta.
- **Backend:** Python + FastAPI, em [`backend/`](backend/README.md).

O sistema roda em **modo servidor**, para uso real (login, perfis, banco de dados, arquivos
renomeados guardados no servidor), ou em **modo offline**, para demonstração (tudo no
navegador, com dados de exemplo).

| Documento | Para quem |
| --- | --- |
| [Manual de uso](docs/MANUAL-DE-USO.md) | Quem usa o sistema no dia a dia (administrativo e administrador) |
| [Instalação e manutenção](docs/IMPLANTACAO.md) | Quem instala e mantém o sistema na empresa (backup, atualização, PostgreSQL) |
| [README do backend](backend/README.md) | Detalhes técnicos da API: rotas, segurança, banco e migrações |

> Dados de exemplo: fornecedores e filiais demonstrativos, **sem CNPJs atribuídos a empresas reais**.

---

## O que o sistema faz

| Tela | Funcionalidades |
|---|---|
| **Visão Geral** | Indicadores do mês, gráfico de processamento, distribuição por departamento, atividades recentes e pendências (com atalhos para as listas filtradas). |
| **Notas em lote** | Várias notas de uma vez: leitura de cada uma, conferência em lista (repetidas apontadas) e **download em ZIP** dos arquivos renomeados em `DOCUMENTOS/{ÁREA}/{FILIAL}/`, com índice para o Excel. |
| **Nova Nota Fiscal** | Upload de PDF/XML → **leitura automática** (XML exato; PDF aproximado; sugestões pelo histórico do fornecedor) → formulário validado → prévia do nome em tempo real → revisão com **conferência obrigatória** dos dados automáticos → registro. |
| **Documentos** | Tabela com 7 filtros, busca pelo número da NF, ordenação e paginação; painel com detalhes, dados fiscais e linha do tempo. Ciclo de vida: **enviar para conferência, registrar inconsistência, conferir/corrigir e classificar**. |
| **Histórico** | Trilha de auditoria: linha do tempo por dia, com filtros de período, filial, departamento, operação e resultado. |
| **Filiais / Fornecedores** | Cadastro, edição, consulta de uso e ativação/desativação, com regras de integridade (siglas, nomes padronizados e CNPJs únicos; campos travados quando já há documentos). |
| **Usuários** (modo servidor) | Cadastro de usuários com perfil **administrador** ou **administrativo**, redefinição de senha e desativação. |
| **Configurações** | Preferências (nome do sistema, formato de data, tema), **layout da renomeação configurável e versionado**, estrutura de pastas, departamentos, backup/restauração dos dados e informações do sistema. |

Recursos transversais: tema claro/escuro, notificações calculadas a partir dos documentos, contador de
pendências no menu, atualização automática das telas (inclusive entre abas) e layout responsivo
(desktop, notebook, tablet e celular).

### Padrão de nomenclatura (padrão original)

```
{FILIAL}-NF{NÚMERO}-{FORNECEDOR}-{ÁREA}-{OC|CTT}{NÚMERO}-{BB|DB}-{DD.MM.AAAA}.{ext}
SSA-NF123456-FRAPORT-OPE-OC987654-BB-30.11.2026.pdf
Pasta: /DOCUMENTOS/{ÁREA}/{FILIAL}/
```

O layout (partes, ordem, separador, prefixo e formato da data) pode ser ajustado em **Configurações**.
Cada alteração gera uma nova versão; documentos já organizados mantêm o nome recebido.

---

## Como executar

Requisitos: **Node.js 22.13+** e npm. Para o modo servidor, também **Python 3.12+** (ver
[`backend/README.md`](backend/README.md)).

O sistema roda de dois jeitos. As telas são as mesmas; só muda de onde vêm os dados.

| Modo | Comandos | Dados | Login |
| --- | --- | --- | --- |
| **Offline** (demonstração) | `npm run dev` | No navegador, com dados de exemplo | Não tem; acesso total |
| **Servidor** (uso real) | `npm run api` **e**, em outro terminal, `npm run dev:api` | No banco da API, compartilhados por todos | E-mail e senha, com perfis |

```bash
npm install        # instala as dependências
npm run dev        # modo offline → http://localhost:5173
npm run api        # API (backend) → http://localhost:8000/docs
npm run dev:api    # modo servidor → http://localhost:5173 (precisa da API no ar)
npm test           # testes automatizados do frontend (Vitest)
npm run api:test   # testes automatizados do backend (pytest)
npm run lint       # análise estática (ESLint)
npm run build      # versão de produção offline em dist/ (build:api para o modo servidor)
npm run api:banco  # mostra o que está gravado no banco (usuários, notas, histórico, arquivos)
npm run api:zerar  # recomeça do zero (com a API desligada): backup + apaga banco e arquivos
```

**Primeiro uso:** com o banco vazio (`DADOS_DEMONSTRATIVOS=false` em `backend/.env`), a tela
de login mostra **"Bem-vindo ao NEXUS NF"** para criar a conta do administrador.

**20 notas de teste** (fictícias: XML, PDF, escaneadas e repetidas): [`exemplos/notas-teste/`](exemplos/notas-teste/LEIA-ME.md).

**Usuários de demonstração do modo servidor** (fictícios):
- `admin@nexus-nf.local` / `nexus-admin-2026`, perfil administrador;
- `mariana.costa@nexus-nf.local` / `nexus-2026`, perfil administrativo.

Arquivos para testar a leitura automática (fictícios, sem valor fiscal): [`exemplos/`](exemplos/).
Para voltar ao estado inicial no modo offline: **Configurações → Dados da aplicação → Restaurar dados demonstrativos**.

---

## Tecnologias

React 19 · Vite 8 · Tailwind CSS 4 · React Router · React Hook Form + Zod · Recharts · pdf.js ·
React Dropzone · date-fns · Sonner · Lucide · Vitest + Testing Library.

---

## Arquitetura

```
páginas (pages/)          → montam a tela
  └─ features/            → componentes e hooks de cada tela (regras de exibição)
       └─ hooks/          → useServico, useFiltrosUrl, useCadastro…
            └─ services/  → ÚNICO ponto de acesso aos dados (assíncrono, como uma API)
                 └─ services/api/mockDb.js → localStorage (substituído pela API no futuro)
```

- **Regras de negócio em funções puras** (`utils/`, `schemas/`, `models/`), testáveis e fáceis de
  reproduzir no backend: nomenclatura, validação de CNPJ (inclusive alfanumérico), leitura de XML/PDF,
  filtros e períodos.
- **Validação com Zod** no frontend (resposta imediata); as mesmas regras devem existir no backend (Pydantic).
- **Filtros na URL** (`?status=pendente&filial=SSA`): links compartilháveis e "voltar" do navegador funcionando.
- **Histórico como trilha de auditoria**: cada operação grava um evento com o responsável e uma
  "fotografia" dos dados do documento.

### Estrutura de pastas

```
src/
├── components/   UI reutilizável (ui/, forms/, tables/, layout/, sidebar/, header/, cadastros/…)
├── features/     dashboard/, nova-nota/, documentos/, historico/, filiais/, fornecedores/, configuracoes/
├── pages/        uma página por rota
├── hooks/        hooks compartilhados
├── services/     serviços de dados (contrato da futura API)
├── schemas/      validações (Zod)
├── models/       listas e definições do domínio
├── utils/        funções puras (nomenclatura, leitura/, datas, máscaras…)
├── mocks/        geradores dos dados demonstrativos
├── context/      tema, preferências, sidebar, autenticação
└── routes/       navegação e rotas
tests/            regras/, leitura/, servicos/, componentes/
exemplos/         XML e PDF fictícios para testar a leitura automática
```

### Integração com o backend

A troca de modo acontece só na camada de serviços:
- **Escolha do modo.** `src/services/api/modo.js` lê `VITE_API_URL`, definido em `.env.api`.
- **Desvio para a API.** Cada função de `src/services/*Service.js` começa com
  `if (MODO_API) return remoto.<função>(…)`. As implementações da API ficam em
  `src/services/remoto/` e devolvem os dados no mesmo formato.
- **Cliente HTTP.** `src/services/remoto/http.js` envia o token e converte os erros da API
  `{mensagem, campo}` no mesmo `ErroDeNegocio` da camada simulada. Assim, os formulários
  mostram o erro no campo certo nos dois modos. Uma sessão vencida volta para o login.
- **Login.** `AuthProvider` faz o login, guarda a sessão e expõe `administrador`, usado para
  esconder ações exclusivas (cadastros, contrato, layout e usuários). Quem protege de verdade
  é o servidor (403).
- **Proxy do Vite.** O Vite repassa `/api` para a API (`vite.config.js`), então não há CORS a
  configurar.

**Leitura automática:** é feita no navegador nos dois modos. No modo servidor, quando o PDF é
**escaneado** (sem texto), a tela pede a leitura à API, que reconhece o texto por **OCR**
(Tesseract) e devolve os campos para conferência.

---

---

## Qualidade

- **Testes automatizados:**
  - **Frontend** (`npm test`, 74 testes): CNPJ, máscaras e datas; nomenclatura; leitura de XML,
    PDF e chave de acesso; filtros e períodos; formulários; serviços; ZIP e índice CSV;
    contrato do fornecedor; cliente da API; componentes.
  - **Backend** (`npm run api:test`, 162 testes):
    - regras iguais às do frontend, com os mesmos casos (inclusive 400 combinações de layout
      comparadas com o JavaScript);
    - cadastros, documentos, lotes e ZIP, leitura de XML e PDF, **OCR de PDF escaneado**, login
      e perfis, **esqueci a senha**, painel e notificações;
    - migrações sincronizadas com os modelos e backup.
- **Revisão visual e de acessibilidade:** todas as telas, incluindo login, Notas em lote e
  Usuários, foram verificadas no **modo servidor** em 3 larguras (1440, 768 e 390 px), nos
  temas claro e escuro. Também foi conferido o painel em notebooks (1024 a 1440 px). Em
  nenhum caso houve rolagem horizontal da página nem violações apontadas pelo axe-core.
- **Fluxos de ponta a ponta no navegador:**
  - login, senha errada e sessão expirada;
  - permissões por perfil;
  - lote com ZIP gerado pelo servidor;
  - cadastro de usuário com troca obrigatória de senha.
- **Segurança:**
  - senhas com scrypt, tokens guardados só em hash e bloqueio após 5 tentativas;
  - XML malicioso recusado;
  - caminhos de arquivo protegidos;
  - índice CSV protegido contra injeção de fórmula;
  - o responsável registrado é sempre o usuário logado.
