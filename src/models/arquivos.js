/** Tipos de arquivo aceitos no recebimento (formato do react-dropzone: MIME → extensões). */
export const TIPOS_ACEITOS = {
  'application/pdf': ['.pdf'],
  'application/xml': ['.xml'],
  'text/xml': ['.xml'],
}

/** Limite ilustrativo de tamanho por arquivo. */
export const TAMANHO_MAXIMO_BYTES = 10 * 1024 * 1024

/** 'NF_123.PDF' → 'pdf' */
export const extensaoDoArquivo = (nome = '') => nome.split('.').pop().toLowerCase()
