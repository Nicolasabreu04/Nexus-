/**
 * Gerador de arquivo ZIP, sem dependências.
 *
 * Os arquivos são guardados sem recompressão (método "store"): PDFs já são
 * comprimidos, e assim o ZIP é montado instantaneamente no navegador.
 * Nomes em UTF-8 (acentos preservados no Windows, macOS e Linux).
 *
 * Quando o frontend usar a API (etapa B8), o ZIP passa a vir pronto do servidor
 * (GET /api/lotes/{id}/zip) e este módulo fica só para o modo offline.
 */

const TABELA_CRC = Array.from({ length: 256 }, (_, n) => {
  let c = n
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
  return c >>> 0
})

/** CRC-32, o código de verificação que o formato ZIP exige para cada arquivo. */
export function crc32(bytes) {
  let crc = 0xffffffff
  for (const byte of bytes) crc = TABELA_CRC[(crc ^ byte) & 0xff] ^ (crc >>> 8)
  return (crc ^ 0xffffffff) >>> 0
}

/** Data e hora no formato do MS-DOS, usado pelo ZIP. */
function dataDos(data) {
  const hora = (data.getHours() << 11) | (data.getMinutes() << 5) | Math.floor(data.getSeconds() / 2)
  const dia = ((data.getFullYear() - 1980) << 9) | ((data.getMonth() + 1) << 5) | data.getDate()
  return { hora, dia }
}

const UTF8 = 0x0800 // bit 11: nome do arquivo em UTF-8

/**
 * @param {{ caminho: string, dados: Uint8Array }[]} arquivos
 * @param {Date} [momento]
 * @returns {Uint8Array} conteúdo do .zip
 */
export function criarZip(arquivos, momento = new Date()) {
  const codificador = new TextEncoder()
  const { hora, dia } = dataDos(momento)
  const partes = []
  const central = []
  let deslocamento = 0

  for (const { caminho, dados } of arquivos) {
    const nome = codificador.encode(caminho)
    const crc = crc32(dados)

    const local = new DataView(new ArrayBuffer(30))
    local.setUint32(0, 0x04034b50, true)
    local.setUint16(4, 20, true)
    local.setUint16(6, UTF8, true)
    local.setUint16(8, 0, true) // método: store
    local.setUint16(10, hora, true)
    local.setUint16(12, dia, true)
    local.setUint32(14, crc, true)
    local.setUint32(18, dados.length, true)
    local.setUint32(22, dados.length, true)
    local.setUint16(26, nome.length, true)
    local.setUint16(28, 0, true)
    partes.push(new Uint8Array(local.buffer), nome, dados)

    const entrada = new DataView(new ArrayBuffer(46))
    entrada.setUint32(0, 0x02014b50, true)
    entrada.setUint16(4, 20, true)
    entrada.setUint16(6, 20, true)
    entrada.setUint16(8, UTF8, true)
    entrada.setUint16(10, 0, true)
    entrada.setUint16(12, hora, true)
    entrada.setUint16(14, dia, true)
    entrada.setUint32(16, crc, true)
    entrada.setUint32(20, dados.length, true)
    entrada.setUint32(24, dados.length, true)
    entrada.setUint16(28, nome.length, true)
    entrada.setUint32(42, deslocamento, true)
    central.push(new Uint8Array(entrada.buffer), nome)

    deslocamento += 30 + nome.length + dados.length
  }

  const tamanhoCentral = central.reduce((total, parte) => total + parte.length, 0)
  const fim = new DataView(new ArrayBuffer(22))
  fim.setUint32(0, 0x06054b50, true)
  fim.setUint16(8, arquivos.length, true)
  fim.setUint16(10, arquivos.length, true)
  fim.setUint32(12, tamanhoCentral, true)
  fim.setUint32(16, deslocamento, true)

  const todas = [...partes, ...central, new Uint8Array(fim.buffer)]
  const resultado = new Uint8Array(todas.reduce((total, parte) => total + parte.length, 0))
  let posicao = 0
  for (const parte of todas) {
    resultado.set(parte, posicao)
    posicao += parte.length
  }
  return resultado
}
