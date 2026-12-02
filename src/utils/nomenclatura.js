import { format, parseISO } from 'date-fns'
import { FORMATOS_VENCIMENTO, MODELO_NOMENCLATURA_PADRAO, SEGMENTOS_NOMENCLATURA } from '../models/nomenclatura.js'

/**
 * Regra de nomenclatura do NEXUS NF.
 *
 * O layout (ordem das partes, separador, prefixo da NF e formato da data) vem do
 * modelo configurado em Configurações. Padrão:
 *
 *   {FILIAL}-NF{NUMERO}-{FORNECEDOR}-{AREA}-{TIPO}{NUMERO}-{PAGAMENTO}-{DD.MM.AAAA}.{ext}
 *   Ex.: SSA-NF123456-FRAPORT-OPE-OC987654-BB-30.11.2026.pdf
 *
 * Funções puras, sem dependência do React — podem ser testadas isoladamente
 * e reproduzidas no backend (Python) com o mesmo comportamento.
 */

/** '2026-11-30' → '30.11.2026' (ou no formato do modelo, ex.: 'AAAAMMDD' → '20261130') */
export function formatarDataNomenclatura(dataIso, formato = MODELO_NOMENCLATURA_PADRAO.formatoVencimento) {
  const padrao = FORMATOS_VENCIMENTO.find((f) => f.valor === formato)?.padrao ?? 'dd.MM.yyyy'
  return format(parseISO(dataIso), padrao)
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

/** Valor e "molde" (exibido enquanto vazio) de cada parte, conforme o modelo. */
function construirSegmento(chave, dados, modelo) {
  switch (chave) {
    case 'filial':
      return { valor: dados.filial || null, molde: 'FILIAL' }
    case 'numeroNf':
      return { valor: dados.numeroNf ? `${modelo.prefixoNf}${dados.numeroNf}` : null, molde: `${modelo.prefixoNf}000000` }
    case 'fornecedor':
      return { valor: dados.fornecedor || null, molde: 'FORNECEDOR' }
    case 'departamento':
      return { valor: dados.departamento || null, molde: 'AREA' }
    case 'referencia':
      return {
        valor: dados.tipoReferencia && dados.numeroReferencia ? `${dados.tipoReferencia}${dados.numeroReferencia}` : null,
        molde: `${dados.tipoReferencia || 'OC'}000000`,
      }
    case 'pagamento':
      return { valor: dados.pagamento || null, molde: 'PG' }
    case 'vencimento':
      return {
        valor: dados.vencimento ? formatarDataNomenclatura(dados.vencimento, modelo.formatoVencimento) : null,
        molde: modelo.formatoVencimento,
      }
    default:
      return { valor: null, molde: chave }
  }
}

/**
 * Quebra a nomenclatura em partes, na ordem do modelo, indicando quais já estão preenchidas.
 * Usada pela prévia em tempo real: partes vazias exibem o `modelo` (molde).
 *
 * @param {object} dados   filial, numeroNf, fornecedor, departamento, tipoReferencia,
 *                         numeroReferencia, pagamento, vencimento ('AAAA-MM-DD' ou null)
 * @param {object} modelo  Layout configurado (padrão: MODELO_NOMENCLATURA_PADRAO)
 * @returns {{ chave: string, rotulo: string, valor: string|null, modelo: string }[]}
 */
export function montarSegmentosNomenclatura(dados, modelo = MODELO_NOMENCLATURA_PADRAO) {
  return modelo.segmentos.map((chave) => {
    const { valor, molde } = construirSegmento(chave, dados, modelo)
    return { chave, rotulo: SEGMENTOS_NOMENCLATURA[chave]?.rotulo ?? chave, valor, modelo: molde }
  })
}

/** Junta as partes com o separador do modelo e acrescenta a extensão. */
export const juntarSegmentos = (segmentos, extensao, modelo = MODELO_NOMENCLATURA_PADRAO) =>
  `${segmentos.map((s) => s.valor ?? s.modelo).join(modelo.separador)}.${extensao}`

/** Monta o nome final a partir de dados completos (todas as partes preenchidas). */
export function gerarNomenclatura({ extensao, ...dados }, modelo = MODELO_NOMENCLATURA_PADRAO) {
  return juntarSegmentos(montarSegmentosNomenclatura(dados, modelo), extensao, modelo)
}

/** Padrão legível do layout: '{FILIAL}-{PREFIXO}{NÚMERO}-…-{DATA}.ext' com os valores do modelo. */
export function descreverLayout(modelo = MODELO_NOMENCLATURA_PADRAO) {
  const partes = modelo.segmentos.map((chave) => {
    if (chave === 'numeroNf') return `${modelo.prefixoNf}{NÚMERO}`
    if (chave === 'vencimento') return modelo.formatoVencimento
    return SEGMENTOS_NOMENCLATURA[chave].formato
  })
  return `${partes.join(modelo.separador)}.ext`
}

/** Limite do nome padronizado do fornecedor no nome do arquivo (o mesmo do cadastro e da API). */
export const LIMITE_FORNECEDOR = 20

/** Mensagem quando um fornecedor sem cadastro gera um nome longo demais para o arquivo. */
export const avisoFornecedorLongo = (nomePadronizado) =>
  nomePadronizado.length > LIMITE_FORNECEDOR
    ? `O nome "${nomePadronizado}" passa de ${LIMITE_FORNECEDOR} letras. Abrevie o nome do fornecedor ou cadastre-o em Fornecedores.`
    : null

/** Pasta prevista para o documento: /DOCUMENTOS/{AREA}/{FILIAL}/ */
export function montarPastaDestino({ departamento, filial }) {
  return `/DOCUMENTOS/${departamento || '—'}/${filial || '—'}/`
}
