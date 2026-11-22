/**
 * Regra oficial de nomenclatura do NEXUS NF.
 *
 *   {FILIAL}-NF{NUMERO}-{FORNECEDOR}-{AREA}-{TIPO}{NUMERO}-{PAGAMENTO}-{DD.MM.AAAA}.{ext}
 *   Ex.: SSA-NF123456-FRAPORT-OPE-OC987654-BB-30.11.2026.pdf
 *
 * Funções puras, sem dependência do React — podem ser testadas isoladamente
 * e reproduzidas no backend (Python) com o mesmo comportamento.
 */

/** '2026-11-30' → '30.11.2026' */
export function formatarDataNomenclatura(dataIso) {
  const [ano, mes, dia] = dataIso.split('-')
  return `${dia}.${mes}.${ano}`
}

/**
 * Padroniza um texto para uso no nome do arquivo:
 * maiúsculas, sem acentos, sem espaços e sem caracteres especiais.
 * 'Fraport Brasil S.A.' → 'FRAPORTBRASILSA'
 */
export function normalizarSegmento(texto = '') {
  return texto
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
}

/**
 * Resolve o nome do fornecedor usado na nomenclatura.
 * Se o fornecedor estiver cadastrado (pelo nome ou pelo nome padronizado), usa o
 * "nome padronizado" do cadastro; senão, normaliza o texto digitado.
 */
export function padronizarFornecedor(nomeDigitado, fornecedoresCadastrados = []) {
  const normalizado = normalizarSegmento(nomeDigitado)
  if (!normalizado) return { nomePadronizado: '', cadastro: null }

  const cadastro =
    fornecedoresCadastrados.find(
      (f) => normalizarSegmento(f.nome) === normalizado || f.nomePadronizado === normalizado,
    ) ?? null

  return { nomePadronizado: cadastro?.nomePadronizado ?? normalizado, cadastro }
}

/**
 * Quebra a nomenclatura em segmentos, indicando quais já estão preenchidos.
 * Usada pela prévia em tempo real: segmentos vazios exibem o `modelo`.
 *
 * @param {{ filial?, numeroNf?, fornecedor?, departamento?, tipoReferencia?,
 *           numeroReferencia?, pagamento?, vencimento? }} dados  vencimento em 'AAAA-MM-DD' (ou null)
 * @returns {{ chave: string, rotulo: string, valor: string|null, modelo: string }[]}
 */
export function montarSegmentosNomenclatura(dados) {
  const tipo = dados.tipoReferencia || 'OC'
  return [
    { chave: 'filial', rotulo: 'Filial', valor: dados.filial || null, modelo: 'FILIAL' },
    { chave: 'numeroNf', rotulo: 'Número da NF', valor: dados.numeroNf ? `NF${dados.numeroNf}` : null, modelo: 'NF000000' },
    { chave: 'fornecedor', rotulo: 'Fornecedor', valor: dados.fornecedor || null, modelo: 'FORNECEDOR' },
    { chave: 'departamento', rotulo: 'Departamento', valor: dados.departamento || null, modelo: 'AREA' },
    {
      chave: 'referencia',
      rotulo: 'Referência',
      valor: dados.tipoReferencia && dados.numeroReferencia ? `${dados.tipoReferencia}${dados.numeroReferencia}` : null,
      modelo: `${tipo}000000`,
    },
    { chave: 'pagamento', rotulo: 'Pagamento', valor: dados.pagamento || null, modelo: 'PG' },
    {
      chave: 'vencimento',
      rotulo: 'Vencimento',
      valor: dados.vencimento ? formatarDataNomenclatura(dados.vencimento) : null,
      modelo: 'DD.MM.AAAA',
    },
  ]
}

/** Monta o nome final a partir de dados completos (todos os segmentos preenchidos). */
export function gerarNomenclatura({ extensao, ...dados }) {
  const nome = montarSegmentosNomenclatura(dados)
    .map((segmento) => segmento.valor)
    .join('-')
  return `${nome}.${extensao}`
}

/** Pasta prevista para o documento: /DOCUMENTOS/{AREA}/{FILIAL}/ */
export function montarPastaDestino({ departamento, filial }) {
  return `/DOCUMENTOS/${departamento || '—'}/${filial || '—'}/`
}
