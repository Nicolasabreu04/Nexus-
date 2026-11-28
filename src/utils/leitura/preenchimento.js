import { brParaIso } from '../datas.js'
import { normalizarCnpj, somenteDigitos } from '../masks.js'
import { normalizarSegmento, padronizarFornecedor } from '../nomenclatura.js'
import { sugerirPeloHistorico } from './historico.js'

/**
 * Junta o que foi lido do documento com os cadastros e o histórico, formando o
 * preenchimento sugerido da nota. Usado pela Nova Nota Fiscal e pelas Notas em lote.
 *
 * Regras:
 *  - fornecedor: pelo CNPJ do emitente; sem ele, pelos nomes lidos da nota;
 *  - filial: pelo CNPJ do destinatário;
 *  - REFERÊNCIA (OC/contrato): vem SOMENTE do contrato cadastrado no fornecedor.
 *    Sem contrato cadastrado, fica em branco para ser digitada na conferência —
 *    o número impresso na nota não é usado (decisão da empresa);
 *  - departamento, filial e pagamento que a nota não traz: histórico do fornecedor.
 *
 * Cada valor automático é registrado em `origens` ('documento' | 'cadastro' | 'historico').
 */

const CAMPOS_REFERENCIA = ['tipoReferencia', 'numeroReferencia']

/** Procura um cadastro (filial ou fornecedor) pelo CNPJ. */
export function buscarPorCnpj(lista, cnpj) {
  if (!cnpj) return null
  const normalizado = normalizarCnpj(cnpj)
  return lista?.find((item) => item.cnpj && normalizarCnpj(item.cnpj) === normalizado) ?? null
}

/**
 * Procura um fornecedor ativo pelos nomes lidos da nota (fantasia, razão social).
 * Aceita o nome exato ou um nome que comece pelo nome padronizado ('FRAPORT BRASIL S.A.' → FRAPORT).
 */
export function buscarFornecedorPorNome(lista, nomes = []) {
  for (const nome of nomes) {
    const normalizado = normalizarSegmento(nome)
    const encontrado = lista?.find(
      (f) => f.ativo && (normalizarSegmento(f.nome) === normalizado || normalizado.startsWith(f.nomePadronizado)),
    )
    if (encontrado) return encontrado
  }
  return null
}

/** Referência vinda do cadastro do fornecedor: contrato cadastrado → CTT + número; senão, nada. */
export const referenciaDoCadastro = (fornecedor) =>
  fornecedor?.numeroContrato ? { tipoReferencia: 'CTT', numeroReferencia: fornecedor.numeroContrato } : null

/**
 * @param {{ campos: object, nomesFornecedor: string[] }} resultado  Leitura do documento.
 * @param {{ fornecedores: object[], filiais: object[], documentos: object[] }} cadastros
 */
export function montarPreenchimento(resultado, { fornecedores = [], filiais = [], documentos = [] }) {
  // A referência impressa na nota é descartada: ela vem só do contrato cadastrado.
  const campos = Object.fromEntries(
    Object.entries(resultado.campos ?? {}).filter(([campo]) => !CAMPOS_REFERENCIA.includes(campo)),
  )
  const origens = {}

  const fornecedorPorCnpj = buscarPorCnpj(fornecedores, campos.cnpjEmitente)
  const fornecedor = fornecedorPorCnpj ?? buscarFornecedorPorNome(fornecedores, resultado.nomesFornecedor)
  if (fornecedor) campos.fornecedor = fornecedor.nome

  const filialPorCnpj = buscarPorCnpj(filiais, campos.cnpjDestinatario)
  if (filialPorCnpj) campos.filial = filialPorCnpj.sigla

  for (const [campo, valor] of Object.entries(campos)) {
    if (valor) origens[campo] = { origem: 'documento', valor }
  }

  const contrato = referenciaDoCadastro(fornecedor)
  if (contrato) {
    for (const [campo, valor] of Object.entries(contrato)) {
      campos[campo] = valor
      origens[campo] = { origem: 'cadastro', valor }
    }
  }

  const fornecedorNomenclatura = padronizarFornecedor(campos.fornecedor, fornecedores).nomePadronizado
  const historico = sugerirPeloHistorico(documentos, fornecedorNomenclatura)
  for (const [campo, valor] of Object.entries(historico?.sugestoes ?? {})) {
    if (!valor || campos[campo]) continue
    campos[campo] = valor
    origens[campo] = { origem: 'historico', valor }
  }

  return { campos, origens, fornecedor, fornecedorPorCnpj, filialPorCnpj, historico, fornecedorNomenclatura }
}

/** Quantos campos vieram do documento e quantos foram sugeridos (cadastro ou histórico). */
export function contarOrigens(origens = {}) {
  const valores = Object.values(origens)
  return {
    camposLidos: valores.filter((o) => o.origem === 'documento').length,
    camposSugeridos: valores.filter((o) => o.origem !== 'documento').length,
  }
}

/** Converte os valores do formulário (texto) para o formato usado na nomenclatura e no registro. */
export function paraDadosDaNota(valores, nomePadronizado) {
  return {
    cnpjEmitente: normalizarCnpj(valores.cnpjEmitente) || null,
    cnpjDestinatario: normalizarCnpj(valores.cnpjDestinatario) || null,
    numeroNf: somenteDigitos(valores.numeroNf),
    filial: valores.filial,
    fornecedor: nomePadronizado,
    departamento: valores.departamento,
    tipoReferencia: valores.tipoReferencia,
    numeroReferencia: somenteDigitos(valores.numeroReferencia),
    pagamento: valores.pagamento,
    dataEmissao: brParaIso(valores.dataEmissao),
    vencimento: brParaIso(valores.vencimento),
  }
}
