import { format } from 'date-fns'
import { STATUS_DOCUMENTO } from '../models/status.js'
import { isoParaBr } from '../utils/datas.js'
import { criarZip } from '../utils/zip.js'

/**
 * ZIP com as notas já renomeadas, organizadas em DOCUMENTOS/{ÁREA}/{FILIAL}/,
 * mais um indice.csv (abre no Excel) relacionando nome original e nome novo.
 *
 * Modo offline: montado no navegador, com os arquivos que o usuário acabou de enviar.
 * Modo servidor: GET /api/lotes/{id}/zip — mesmo conteúdo, gerado pelo servidor.
 */

const COLUNAS = [
  'Nome final',
  'Pasta',
  'Nome original',
  'NF',
  'Fornecedor',
  'Filial',
  'Departamento',
  'Referência',
  'Pagamento',
  'Vencimento',
  'Status',
]

const BOM = String.fromCharCode(0xfeff)

const celula = (valor) => {
  let texto = String(valor ?? '')
  // Injeção de fórmula: um nome de arquivo como "=HYPERLINK(...)" seria executado pelo Excel.
  // O apóstrofo no início faz o conteúdo ser tratado como texto.
  if (/^[=+\-@\t\r]/.test(texto)) texto = `'${texto}`
  return /[;"\n]/.test(texto) ? `"${texto.replaceAll('"', '""')}"` : texto
}

export function montarIndiceCsv(documentos) {
  const linhas = documentos.map((d) =>
    [
      d.nomeFinal,
      d.pastaDestino,
      d.arquivoOriginal?.nome,
      d.numeroNf,
      d.fornecedor,
      d.filial,
      d.departamento,
      `${d.tipoReferencia ?? ''}${d.numeroReferencia ?? ''}`,
      d.pagamento,
      d.vencimento ? isoParaBr(d.vencimento) : '',
      STATUS_DOCUMENTO[d.status]?.rotulo ?? d.status,
    ]
      .map(celula)
      .join(';'),
  )
  // BOM no início: o Excel reconhece os acentos (UTF-8) ao abrir com duplo clique.
  return `${BOM}${[COLUNAS.join(';'), ...linhas].join('\r\n')}\r\n`
}

/**
 * @param {{ documento: object, arquivo: File }[]} registrados
 * @param {{ estrutura?: 'pastas'|'plana' }} opcoes
 * @returns {Promise<{ blob: Blob, nome: string }>}
 */
export async function gerarZipDosDocumentos(registrados, { estrutura = 'pastas' } = {}) {
  const usados = new Set()
  const arquivos = []
  for (const { documento, arquivo } of registrados) {
    const pasta = estrutura === 'pastas' ? documento.pastaDestino.replace(/^\/+/, '') : ''
    let caminho = `${pasta}${documento.nomeFinal}`
    for (let n = 2; usados.has(caminho); n++) caminho = `${pasta}${documento.nomeFinal.replace(/(\.[^.]+)$/, ` (${n})$1`)}`
    usados.add(caminho)
    arquivos.push({ caminho, dados: new Uint8Array(await arquivo.arrayBuffer()) })
  }
  const indice = new TextEncoder().encode(montarIndiceCsv(registrados.map((r) => r.documento)))
  arquivos.push({ caminho: 'indice.csv', dados: indice })

  const nome = `NEXUS-NF_lote-${registrados.length}-notas_${format(new Date(), "yyyy-MM-dd_HH'h'mm")}.zip`
  return { blob: new Blob([criarZip(arquivos)], { type: 'application/zip' }), nome }
}
