# 20 notas fiscais de teste

Notas **fictícias e sem valor fiscal**, para testar o NEXUS NF do zero. As empresas têm
"EXEMPLO" ou "TESTE" no nome, e os CNPJs são números de teste com dígitos verificadores
válidos: nenhum pertence a uma empresa real.

Para gerar de novo: `backend\.venv\Scripts\python.exe exemplos\gerar_notas_teste.py`.

## 1. Cadastre antes de enviar as notas (como administrador)

**Filiais de teste** (tela Filiais → Adicionar filial):

| Sigla | Nome | Cidade / UF | CNPJ |
| --- | --- | --- | --- |
| TSA | Filial Teste A | Recife / PE | 88.999.000/0001-98 |
| TSB | Filial Teste B | Salvador / BA | 88.999.000/0002-79 |

Com o CNPJ cadastrado, a filial é preenchida sozinha pelo destinatário da nota.

**Fornecedores** (tela Fornecedores → Adicionar fornecedor). Deixe a **Gráfica Nova de fora**
de propósito, para ver o aviso de fornecedor sem cadastro:

| Nome | Nome padronizado | CNPJ | Contrato |
| --- | --- | --- | --- |
| Papelaria Exemplo | PAPELARIA | 11.222.333/0001-81 | — |
| Limpeza Brilho Exemplo | LIMPEZA | 22.333.444/0001-81 | — |
| Manutenção Predial Exemplo | MANUTENCAO | 33.444.555/0001-81 | — |
| Telecom Exemplo | TELECOM | 44.555.666/0001-81 | **77001** |
| Software Exemplo | SOFTWARE | 55.666.777/0001-81 | — |
| Alfa Transportes Exemplo | ALFATRANSP | AB.1CD.2EF/0001-70 | — |
| Energia Exemplo | ENERGIA | 66.777.888/0001-81 | **88002** |

Notas de fornecedor **com contrato** já chegam com a referência `CTT` + número. Nas demais,
a referência fica em branco: digite a **OC** da tabela abaixo, como faria no dia a dia.

## 2. As notas

| Arquivo | Fornecedor | NF | OC para digitar | O que testa |
| --- | --- | --- | --- | --- |
| 01-papelaria-xml.xml | Papelaria | 10231 | 4500200101 | XML completo: todos os campos lidos |
| 02-limpeza-xml.xml | Limpeza | 5512 | 4500200102 | Pagamento por depósito (DB) |
| 03-manutencao-xml.xml | Manutenção | 880 | 4500200103 | Mesma NF do PDF 19 |
| 04-telecom-xml.xml | Telecom | 77801 | (contrato) | Referência vinda do contrato cadastrado |
| 05-software-xml.xml | Software | 3045 | 4500200105 | 3 parcelas: usa o primeiro vencimento |
| 06-transportes-xml.xml | Alfa Transportes | 1290 | 4500200106 | CNPJ alfanumérico |
| 07-papelaria-xml.xml | Papelaria | 10297 | 4500200107 | Vencimento já passou |
| 08-limpeza-xml.xml | Limpeza | 5570 | 4500200108 | Mesmo fornecedor, outra filial |
| 09-grafica-xml.xml | Gráfica Nova | 412 | 4500200109 | Fornecedor sem cadastro |
| 10-manutencao-xml.xml | Manutenção | 901 | 4500200110 | Vence em poucos dias (notificação) |
| 11-telecom-pdf.pdf | Telecom | 77815 | (contrato) | PDF com texto (DANFE) |
| 12-software-pdf.pdf | Software | 3061 | 4500200112 | PDF com texto |
| 13-papelaria-pdf.pdf | Papelaria | 10305 | 4500200113 | PDF, pagamento por depósito |
| 14-transportes-pdf.pdf | Alfa Transportes | 1302 | 4500200114 | PDF, CNPJ alfanumérico |
| 15-limpeza-escaneado.pdf | Limpeza | 5588 | 4500200115 | **PDF escaneado**: lido por OCR |
| 16-grafica-escaneado.pdf | Gráfica Nova | 433 | 4500200116 | Escaneado + fornecedor sem cadastro |
| 17-energia-nf3e.xml | Energia | 66120 | (contrato) | Conta de energia (NF3e) |
| 18-copia-da-nota-01.xml | Papelaria | 10231 | — | **Repetida**: cópia da nota 01 |
| 19-manutencao-pdf.pdf | Manutenção | 880 | — | **Repetida**: PDF da mesma NF do XML 03 |
| 20-grafica-sem-venc.xml | Gráfica Nova | 440 | 4500200120 | Sem vencimento: o sistema pede para preencher |

**O departamento não vem na nota.** Escolha ADM, OPE ou TI na conferência. A partir da
segunda nota do mesmo fornecedor, o sistema já sugere o departamento pelo histórico.

## 3. Resultado esperado

- **01 a 17 e 20:** registradas e renomeadas. O ZIP traz as pastas
  `DOCUMENTOS/{ÁREA}/{FILIAL}/` e o `indice.csv`.
- **18 e 19:** marcadas como **Repetida**. Elas não entram: a 18 porque a 01 já foi
  registrada, e a 19 porque é a mesma NF do XML 03.
- **15 e 16:** campos preenchidos com o aviso "reconhecido por OCR". O OCR só funciona no
  modo servidor e com o Tesseract instalado.
- **Tela Fornecedores:** aviso amarelo com **GRAFICANOVA**, que aparece em notas mas não
  tem cadastro.
- **Visão Geral e sino:** a nota 07 como vencida e a 04 e a 10 vencendo nos próximos dias.
