# NEXUS NF — Manual de uso

O NEXUS NF classifica as notas fiscais recebidas e **renomeia os arquivos** num padrão
único. O nome final diz a filial, o fornecedor, o departamento, a referência, o pagamento
e o vencimento:

```
SSA-NF123456-FRAPORT-OPE-OC987654-BB-30.11.2026.pdf
│   │        │       │   │        │  └ vencimento
│   │        │       │   │        └ pagamento (BB boleto · DB depósito)
│   │        │       │   └ referência (OC ordem de compra · CTT contrato)
│   │        │       └ departamento (ADM · OPE · TI)
│   │        └ fornecedor (nome padronizado)
│   └ número da nota
└ filial
```

Os arquivos ficam organizados em pastas `DOCUMENTOS/{DEPARTAMENTO}/{FILIAL}/`.

---

## 1. Entrar no sistema

1. Abra o endereço informado pelo administrador (por exemplo, `http://servidor:5173`).
   **No primeiro uso do sistema**, ainda sem nenhum usuário, aparece **"Bem-vindo ao NEXUS
   NF"**. Quem preencher cria a conta de **administrador** e entra direto.
2. Digite o **e-mail** e a **senha** e clique em **Entrar**.
3. **No primeiro acesso**, o sistema pede para você criar uma senha própria: ao menos 8
   caracteres, com letras e números.

**Bom saber:**
- **Senha errada 5 vezes seguidas:** a conta fica bloqueada por 15 minutos.
- **Esqueceu a senha?** Na tela de entrada, clique em **Esqueceu a senha?** e informe o seu
  e-mail. Você recebe um link (válido por 30 minutos e uma única vez) para criar uma senha
  nova. Se o e-mail não chegar, o administrador também pode redefinir a senha.
- **Trocar a senha:** clique no seu avatar (círculo com as suas iniciais, no canto superior
  direito) e depois em **Alterar senha**.
- **Validade do acesso:** 10 horas, um dia de trabalho. Depois disso, entre de novo.

## 2. Os dois perfis

| Perfil | Pode |
| --- | --- |
| **Administrativo** | Registrar notas (uma ou várias), conferir, classificar, registrar inconsistências, baixar ZIPs e consultar tudo |
| **Administrador** | Tudo o que o administrativo faz, e também: cadastrar filiais e fornecedores (inclusive o **contrato**), ajustar o layout da renomeação e gerenciar usuários |

## 3. Registrar uma nota (Nova Nota Fiscal)

1. Menu **Nova Nota Fiscal**: arraste o arquivo ou clique em **Selecionar arquivo**.
   **Prefira o XML**, que é lido com exatidão. A leitura do PDF é aproximada, e a do **PDF
   escaneado** (foto ou papel passado no scanner) é feita por **OCR**: o sistema reconhece o
   texto na imagem. Nesse caso aparece um aviso, e números parecidos podem vir trocados.
   Confira com atenção redobrada.
2. Clique em **Continuar**. O sistema lê a nota e preenche os campos sozinho. Cada campo
   preenchido automaticamente ganha um selo que mostra de onde veio:
   - **Lido do XML/PDF:** veio do próprio documento;
   - **Contrato do cadastro:** veio do número de contrato cadastrado no fornecedor;
   - **Sugerido pelo histórico:** é o que costuma ser usado nas notas anteriores desse
     fornecedor (departamento, filial, pagamento).
3. **Confira cada campo com o documento** e complete o que faltar:
   - **Referência:** só vem preenchida se o fornecedor tiver **contrato cadastrado**. Sem
     contrato, digite a OC ou o contrato.
   - **Filial:** vem preenchida quando o CNPJ do destinatário está cadastrado na filial.
4. À direita, a **prévia** mostra o nome que o arquivo vai ter. Clique em **Revisar
   informações**.
5. Na revisão, marque **"Conferi os dados…"** e clique em **Confirmar processamento**.

## 4. Registrar várias notas de uma vez (Notas em lote)

1. Menu **Notas em lote**: arraste várias notas ou clique em **Selecionar arquivos**. Na
   janela do Windows, segure **Ctrl** e clique em cada arquivo, ou use **Ctrl + A** para
   escolher todos da pasta. O limite é de 50 por lote.
2. Cada nota é lida e aparece na lista com o nome que vai receber e a situação:
   - **Pronta:** tudo preenchido;
   - **Faltam dados:** clique em **Conferir** e complete os campos;
   - **Repetida:** já está registrada no sistema, ou aparece duas vezes no lote (por
     exemplo, o XML e o PDF da mesma nota). Não será registrada.
3. Use **Conferir** em cada nota para revisar os dados e clique em **Salvar conferência**.
   O ícone de lixeira tira uma nota do lote.
4. Marque **"Conferi os dados das notas prontas…"** e clique em **Registrar e baixar ZIP**.
5. O **ZIP** baixado traz:
   - as notas **já renomeadas**, nas pastas `DOCUMENTOS/{DEPARTAMENTO}/{FILIAL}/`;
   - o arquivo **`indice.csv`**, que abre no Excel e relaciona nome original, nome novo,
     NF, fornecedor e vencimento.

Se fechar a página sem querer, use **Baixar ZIP novamente** enquanto a lista ainda estiver
aberta.

## 5. Acompanhar os documentos

- **Visão Geral:** os números do mês, o gráfico dos últimos 6 meses e as **pendências**
  (aguardando conferência, com inconsistência, vencendo nos próximos 7 dias).
- **Documentos:** a lista completa, com busca e filtros (filial, departamento, situação,
  período, vencimento). Clique numa nota para ver os detalhes, o histórico e o botão
  **Baixar arquivo**, que baixa o arquivo já renomeado.
- **Ciclo de uma nota:**
  - **Pendente:** use **Enviar para conferência** ou **Conferir e classificar**;
  - **Em conferência:** use **Conferir e classificar** ou **Registrar inconsistência**
    (descreva o problema);
  - **Com inconsistência:** depois de resolver, use **Corrigir e classificar**.
- **Histórico:** tudo o que aconteceu com cada nota, quem fez e quando.
- **Sino (notificações):** avisa notas aguardando conferência, inconsistências e
  vencimentos dos próximos 3 dias. O que você marca como lido vale só para você.

## 6. Tarefas do administrador

- **Filiais:** cadastre as filiais com a **sigla** (que entra no nome do arquivo) e o
  **CNPJ**. Com o CNPJ cadastrado, a filial é identificada automaticamente pelo destinatário
  da nota.
- **Fornecedores:**
  - **Nome padronizado:** é o que vai no nome do arquivo, por exemplo `FRAPORT`.
  - **CNPJ:** permite identificar o fornecedor automaticamente pelo emitente da nota.
  - **Número do contrato:** se as notas do fornecedor são cobradas por contrato, preencha.
    A referência `CTT` + número entra sozinha nas notas desse fornecedor.
  - O aviso amarelo no topo da tela mostra fornecedores que aparecem em notas, mas ainda
    não foram cadastrados.
- **Siglas e nomes travados:** depois que existem notas com uma sigla ou um nome
  padronizado, eles não podem mais mudar, porque já estão no nome dos arquivos. Para parar
  de usar um cadastro, **desative-o**.
- **Configurações → Layout da renomeação:** muda a ordem das partes, o separador, o prefixo
  da NF e o formato da data. Vale para as notas registradas a partir daí; as antigas mantêm
  o nome. Cada mudança fica registrada como uma nova versão.
- **Usuários:**
  - **Cadastrar:** informe nome, e-mail, perfil e uma senha inicial. A pessoa troca essa
    senha no primeiro acesso.
  - **Editar ou redefinir senha:** use quando alguém esquecer a senha. A pessoa é
    desconectada e define uma senha nova ao entrar.
  - **Desativar:** a pessoa perde o acesso na hora. O nome dela continua no histórico das
    notas.
