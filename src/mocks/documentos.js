import {
  addDays,
  addMinutes,
  differenceInCalendarDays,
  endOfMonth,
  format,
  getDaysInMonth,
  min,
  setHours,
  setMinutes,
  startOfMonth,
  subDays,
  subMonths,
} from 'date-fns'
import { gerarNomenclatura, montarPastaDestino } from '../utils/nomenclatura.js'
import { FILIAIS_DEMO } from './filiais.js'
import { FORNECEDORES_DEMO } from './fornecedores.js'
import { USUARIO_DEMO } from './usuario.js'

/**
 * Gera ~6 meses de documentos fiscais demonstrativos, com datas relativas ao dia
 * em que os dados são criados. Usa um gerador pseudoaleatório com semente fixa:
 * a mesma data gera sempre o mesmo conjunto (útil para apresentações).
 *
 * Formato de cada documento (espelha o futuro schema da API):
 * {
 *   id, cnpjEmitente, cnpjDestinatario, numeroNf, filial, fornecedor, departamento,
 *   tipoReferencia: 'OC'|'CTT', numeroReferencia, pagamento: 'BB'|'DB',
 *   dataEmissao: 'AAAA-MM-DD', vencimento: 'AAAA-MM-DD',
 *   arquivoOriginal: { nome, extensao, tamanho },
 *   nomeFinal, pastaDestino, status, observacao,
 *   recebidoEm: ISO, processadoEm: ISO|null, responsavel
 * }
 */

/** Notas recebidas nos 5 meses anteriores completos (do mais antigo ao mais recente). */
const VOLUME_MESES_ANTERIORES = [34, 41, 38, 47, 52]
/** Volume projetado para o mês atual completo; é proporcional ao dia de hoje. */
const VOLUME_MES_ATUAL = 56

const fornecedor = (id) => FORNECEDORES_DEMO.find((f) => f.id === id).nomePadronizado

/** Perfil de compra: fornecedor, área que costuma atendê-lo e chance de ser contrato. */
const PERFIS = [
  { fornecedor: fornecedor('for-fraport'), departamento: 'OPE', chanceContrato: 0.2, peso: 22 },
  { fornecedor: fornecedor('for-enel'), departamento: 'ADM', chanceContrato: 0.9, peso: 14 },
  { fornecedor: fornecedor('for-manut'), departamento: 'OPE', chanceContrato: 0.5, peso: 16 },
  { fornecedor: fornecedor('for-limpeza'), departamento: 'OPE', chanceContrato: 0.7, peso: 12 },
  { fornecedor: fornecedor('for-papelaria'), departamento: 'ADM', chanceContrato: 0, peso: 11 },
  { fornecedor: fornecedor('for-telecom'), departamento: 'TI', chanceContrato: 0.8, peso: 9 },
  { fornecedor: fornecedor('for-software'), departamento: 'TI', chanceContrato: 0.6, peso: 8 },
]

const PESO_FILIAL = { SSA: 26, REC: 22, SEDE: 20, MAO: 16, HQ2: 16 }
const FILIAIS = FILIAIS_DEMO.map((f) => ({ sigla: f.sigla, peso: PESO_FILIAL[f.sigla] ?? 10 }))

/** Notas recebidas há até N dias ainda podem estar em andamento; as mais antigas já foram processadas. */
const DIAS_EM_ANDAMENTO = 14

const STATUS_RECENTES = [
  { valor: 'processado', peso: 45 },
  { valor: 'pendente', peso: 24 },
  { valor: 'em_conferencia', peso: 19 },
  { valor: 'inconsistente', peso: 12 },
]

const INCONSISTENCIAS = [
  { texto: 'Número da ordem de compra não informado', semReferencia: true },
  { texto: 'CNPJ do destinatário não corresponde à filial', semReferencia: false },
  { texto: 'Data de vencimento ilegível no documento', semReferencia: false },
]

// --- utilitários de aleatoriedade determinística ------------------------------

function mulberry32(semente) {
  return function () {
    let t = (semente += 0x6d2b79f5)
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const inteiro = (rand, minimo, maximo) => Math.floor(rand() * (maximo - minimo + 1)) + minimo
const digitos = (rand, quantidade) => String(inteiro(rand, 10 ** (quantidade - 1), 10 ** quantidade - 1))
const escolher = (rand, lista) => lista[Math.floor(rand() * lista.length)]

function escolherPonderado(rand, itens) {
  let alvo = rand() * itens.reduce((soma, item) => soma + item.peso, 0)
  for (const item of itens) {
    alvo -= item.peso
    if (alvo <= 0) return item
  }
  return itens.at(-1)
}

/** Data/hora aleatória entre início e fim, em horário comercial e nunca no futuro. */
function dataComercial(rand, inicio, fim, agora) {
  const base = new Date(inicio.getTime() + rand() * (fim.getTime() - inicio.getTime()))
  const comHorario = setMinutes(setHours(base, inteiro(rand, 8, 17)), inteiro(rand, 0, 59))
  return comHorario > agora ? agora.getTime() - inteiro(rand, 5, 240) * 60_000 : comHorario.getTime()
}

// --- geração -------------------------------------------------------------------

function gerarDocumento(rand, inicio, fim, agora) {
  const perfil = escolherPonderado(rand, PERFIS)
  const filial = escolherPonderado(rand, FILIAIS).sigla
  const recebido = new Date(dataComercial(rand, inicio, fim, agora))

  const recente = differenceInCalendarDays(agora, recebido) <= DIAS_EM_ANDAMENTO
  const status = recente
    ? escolherPonderado(rand, STATUS_RECENTES).valor
    : rand() < 0.015
      ? 'inconsistente'
      : 'processado'

  const emissao = subDays(recebido, inteiro(rand, 0, 3))
  const vencimento = addDays(emissao, escolher(rand, [10, 15, 20, 28, 30, 45]))
  const tipoReferencia = rand() < perfil.chanceContrato ? 'CTT' : 'OC'
  const numeroReferencia = tipoReferencia === 'OC' ? digitos(rand, 6) : digitos(rand, 5)
  const extensao = rand() < 0.8 ? 'pdf' : 'xml'
  const numeroNf = digitos(rand, 6)
  const inconsistencia = status === 'inconsistente' ? escolher(rand, INCONSISTENCIAS) : null

  const dados = {
    cnpjEmitente: null,
    cnpjDestinatario: null,
    numeroNf,
    filial,
    fornecedor: perfil.fornecedor,
    departamento: perfil.departamento,
    tipoReferencia,
    numeroReferencia: inconsistencia?.semReferencia ? null : numeroReferencia,
    pagamento: rand() < 0.65 ? 'BB' : 'DB',
    dataEmissao: format(emissao, 'yyyy-MM-dd'),
    vencimento: format(vencimento, 'yyyy-MM-dd'),
  }

  const processado = status === 'processado'
  const processadoEm = processado ? min([addMinutes(recebido, inteiro(rand, 20, 60 * 30)), agora]) : null

  return {
    ...dados,
    arquivoOriginal: {
      nome: `NF_${numeroNf}.${extensao}`,
      extensao,
      tamanho: extensao === 'pdf' ? inteiro(rand, 90_000, 1_400_000) : inteiro(rand, 8_000, 40_000),
    },
    nomeFinal: dados.numeroReferencia ? gerarNomenclatura({ ...dados, extensao }) : null,
    pastaDestino: montarPastaDestino(dados),
    status,
    observacao: inconsistencia?.texto ?? null,
    recebidoEm: recebido.toISOString(),
    processadoEm: processadoEm?.toISOString() ?? null,
    responsavel: processado ? USUARIO_DEMO.nome : null,
  }
}

export function gerarDocumentosDemo(agora = new Date()) {
  const rand = mulberry32(20261121)
  const documentos = []

  for (let mesesAtras = 5; mesesAtras >= 0; mesesAtras--) {
    const inicio = startOfMonth(subMonths(agora, mesesAtras))
    const fim = mesesAtras === 0 ? agora : endOfMonth(inicio)
    const quantidade =
      mesesAtras === 0
        ? Math.max(6, Math.round((VOLUME_MES_ATUAL * agora.getDate()) / getDaysInMonth(agora)))
        : VOLUME_MESES_ANTERIORES[5 - mesesAtras]

    for (let i = 0; i < quantidade; i++) {
      documentos.push(gerarDocumento(rand, inicio, fim, agora))
    }
  }

  documentos.sort((a, b) => b.recebidoEm.localeCompare(a.recebidoEm))
  return documentos.map((documento, indice) => ({
    id: `doc-${String(documentos.length - indice).padStart(4, '0')}`,
    ...documento,
  }))
}
