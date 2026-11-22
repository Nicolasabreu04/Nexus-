/**
 * Layout da renomeação (padrão de nomenclatura), configurável pela empresa
 * em Configurações → Organização de documentos.
 *
 * Formato persistido (futuro: GET/PUT /configuracoes/nomenclatura):
 * { versao, segmentos: string[] (ordem e quais entram), separador, prefixoNf,
 *   formatoVencimento, atualizadoEm, atualizadoPor }
 */

/** Partes possíveis do nome. `obrigatorio`: identifica a nota e não pode ser removida. */
export const SEGMENTOS_NOMENCLATURA = {
  filial: { rotulo: 'Filial', formato: '{FILIAL}', origem: 'Sigla da filial — cadastrada em Filiais', obrigatorio: false },
  numeroNf: { rotulo: 'Número da NF', formato: '{PREFIXO}{NÚMERO}', origem: 'Número da nota fiscal, apenas dígitos', obrigatorio: true },
  fornecedor: { rotulo: 'Fornecedor', formato: '{FORNECEDOR}', origem: 'Nome padronizado — cadastrado em Fornecedores', obrigatorio: true },
  departamento: { rotulo: 'Departamento', formato: '{ÁREA}', origem: 'Departamento responsável: ADM, OPE ou TI', obrigatorio: false },
  referencia: { rotulo: 'Referência', formato: '{OC|CTT}{NÚMERO}', origem: 'Ordem de compra ou contrato', obrigatorio: false },
  pagamento: { rotulo: 'Pagamento', formato: '{BB|DB}', origem: 'Boleto bancário ou depósito bancário', obrigatorio: false },
  vencimento: { rotulo: 'Vencimento', formato: '{DATA}', origem: 'Data de vencimento', obrigatorio: false },
}

export const CHAVES_SEGMENTOS = Object.keys(SEGMENTOS_NOMENCLATURA)

export const SEPARADORES = [
  { valor: '-', rotulo: 'Hífen ( - )' },
  { valor: '_', rotulo: 'Sublinhado ( _ )' },
  { valor: '.', rotulo: 'Ponto ( . )' },
]

/** Formatos da data no nome do arquivo: rótulo exibido → padrão do date-fns. */
export const FORMATOS_VENCIMENTO = [
  { valor: 'DD.MM.AAAA', padrao: 'dd.MM.yyyy' },
  { valor: 'DD-MM-AAAA', padrao: 'dd-MM-yyyy' },
  { valor: 'DD.MM.AA', padrao: 'dd.MM.yy' },
  { valor: 'AAAA-MM-DD', padrao: 'yyyy-MM-dd' },
  { valor: 'AAAAMMDD', padrao: 'yyyyMMdd' },
]

/** Padrão oficial do projeto: SSA-NF123456-FRAPORT-OPE-OC987654-BB-30.11.2026.pdf */
export const MODELO_NOMENCLATURA_PADRAO = {
  versao: 1,
  segmentos: [...CHAVES_SEGMENTOS],
  separador: '-',
  prefixoNf: 'NF',
  formatoVencimento: 'DD.MM.AAAA',
  atualizadoEm: null,
  atualizadoPor: null,
}

/** Exemplo usado para ilustrar o layout (dados do enunciado do projeto). */
export const EXEMPLO_NOMENCLATURA = {
  filial: 'SSA',
  numeroNf: '123456',
  fornecedor: 'FRAPORT',
  departamento: 'OPE',
  tipoReferencia: 'OC',
  numeroReferencia: '987654',
  pagamento: 'BB',
  vencimento: '2026-11-30',
}
