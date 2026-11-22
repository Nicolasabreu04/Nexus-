# NEXUS NF

Sistema web para **recebimento, classificação e renomeação padronizada de notas fiscais** de fornecedores.
Projeto de Trabalho de Conclusão de Curso (Ciência da Computação).

Nesta fase existe **apenas o frontend**: os dados ficam no navegador, atrás de uma camada de serviços
preparada para ser substituída por uma API em **Python + FastAPI**, sem mudanças nas telas.

> Dados de exemplo: fornecedores e filiais demonstrativos, **sem CNPJs atribuídos a empresas reais**.

---

## O que o sistema faz

| Tela | Funcionalidades |
|---|---|
| **Visão Geral** | Indicadores do mês, gráfico de processamento, distribuição por departamento, atividades recentes e pendências (com atalhos para as listas filtradas). |
| **Nova Nota Fiscal** | Upload de PDF/XML → **leitura automática** (XML exato; PDF aproximado; sugestões pelo histórico do fornecedor) → formulário validado → prévia do nome em tempo real → revisão com **conferência obrigatória** dos dados automáticos → registro. |
| **Documentos** | Tabela com 7 filtros, busca pelo número da NF, ordenação e paginação; painel com detalhes, dados fiscais e linha do tempo. Ciclo de vida: **enviar para conferência, registrar inconsistência, conferir/corrigir e classificar**. |
| **Histórico** | Trilha de auditoria: linha do tempo por dia, com filtros de período, filial, departamento, operação e resultado. |
| **Filiais / Fornecedores** | Cadastro, edição, consulta de uso e ativação/desativação, com regras de integridade (siglas, nomes padronizados e CNPJs únicos; campos travados quando já há documentos). |
| **Configurações** | Preferências (nome do sistema, formato de data, tema), **layout da renomeação configurável e versionado**, estrutura de pastas, departamentos, backup/restauração dos dados e informações do sistema. |

Recursos transversais: tema claro/escuro, notificações calculadas a partir dos documentos, contador de
pendências no menu, atualização automática das telas (inclusive entre abas) e layout responsivo
(desktop, notebook, tablet e celular).

### Padrão de nomenclatura (padrão original)

```
{FILIAL}-NF{NÚMERO}-{FORNECEDOR}-{ÁREA}-{OC|CTT}{NÚMERO}-{BB|DB}-{DD.MM.AAAA}.{ext}
SSA-NF123456-FRAPORT-OPE-OC987654-BB-30.11.2026.pdf
Pasta prevista: /DOCUMENTOS/{ÁREA}/{FILIAL}/
```

O layout (partes, ordem, separador, prefixo e formato da data) pode ser ajustado em **Configurações**.
Cada alteração gera uma nova versão; documentos já organizados mantêm o nome recebido.

---

## Como executar

Requisitos: **Node.js 22.13+** e npm.

```bash
npm install        # instala as dependências
npm run dev        # ambiente de desenvolvimento → http://localhost:5173
npm test           # testes automatizados (Vitest)
npm run lint       # análise estática (ESLint)
npm run build      # versão de produção em dist/
npm run preview    # serve a versão de produção → http://localhost:4173
```

Arquivos para testar a leitura automática (fictícios, sem valor fiscal): [`exemplos/`](exemplos/).
Para voltar ao estado inicial: **Configurações → Dados da aplicação → Restaurar dados demonstrativos**.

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

### Integração com o backend (planejada)

Cada função de `src/services/` documenta o endpoint que a substituirá:

| Serviço | Endpoints previstos |
|---|---|
| Documentos | `GET /documentos` · `POST /documentos` (multipart) · `POST /documentos/{id}/enviar-conferencia` · `POST /documentos/{id}/inconsistencia` · `POST /documentos/{id}/classificar` · `GET /documentos/pendencias` |
| Leitura | `POST /documentos/leitura` (incluindo OCR de PDFs digitalizados) |
| Histórico | `GET /historico` · `GET /documentos/{id}/historico` |
| Filiais | `GET/POST/PUT /filiais` · `PATCH /filiais/{id}/status` · `GET /filiais/{sigla}/uso` |
| Fornecedores | `GET/POST/PUT /fornecedores` · `PATCH /fornecedores/{id}/status` · `GET /fornecedores/{id}/uso` · `GET /fornecedores/sem-cadastro` |
| Configurações | `GET/PUT /configuracoes/nomenclatura` (administrador) |
| Visão Geral / avisos | `GET /dashboard/resumo` · `GET /notificacoes` |

Ficam para o backend: persistência em banco (SQLite → PostgreSQL), **movimentação real dos arquivos**
para as pastas, OCR, autenticação e permissões.

---

## Qualidade

- **Testes automatizados** (`npm test`): validação de CNPJ, máscaras e datas; nomenclatura (padrão e
  layouts personalizados); leitura de XML (NF-e, NF3e), PDF e chave de acesso; filtros, períodos e
  paginação; validação dos formulários; serviços (registro, duplicidade, ciclo de vida, cadastros,
  restauração) e componentes.
- **Revisão de responsividade e acessibilidade**: as 7 telas foram verificadas em 4 larguras
  (1440, 1280, 768 e 390 px) nos temas claro e escuro, sem rolagem horizontal da página e sem violações
  apontadas pelo axe-core (contraste, nomes acessíveis, hierarquia de títulos, navegação por teclado).
