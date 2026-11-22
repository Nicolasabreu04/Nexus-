/**
 * Filiais de exemplo informadas para o projeto.
 * As demais (26 no total) serão cadastradas pela tela de Filiais ou pela API.
 * CNPJ propositalmente vazio: não há dados reais cadastrados.
 */
/** Quantidade de filiais da empresa (meta de cadastro exibida na tela de Filiais). */
export const TOTAL_FILIAIS_EMPRESA = 26

export const FILIAIS_DEMO = [
  { id: 'fil-ssa', sigla: 'SSA', nome: 'Salvador', cidade: 'Salvador', uf: 'BA', cnpj: null, ativa: true },
  { id: 'fil-mao', sigla: 'MAO', nome: 'Manaus', cidade: 'Manaus', uf: 'AM', cnpj: null, ativa: true },
  { id: 'fil-rec', sigla: 'REC', nome: 'Recife', cidade: 'Recife', uf: 'PE', cnpj: null, ativa: true },
  {
    id: 'fil-sede',
    sigla: 'SEDE',
    nome: 'Sede Administrativa Recife',
    cidade: 'Recife',
    uf: 'PE',
    cnpj: null,
    ativa: true,
  },
  {
    id: 'fil-hq2',
    sigla: 'HQ2',
    nome: 'Sede Administrativa São Paulo',
    cidade: 'São Paulo',
    uf: 'SP',
    cnpj: null,
    ativa: true,
  },
]
