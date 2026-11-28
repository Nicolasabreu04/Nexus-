import { DEPARTAMENTOS } from '../../models/departamentos.js'

/**
 * Uso de um cadastro (filial ou fornecedor) nos documentos registrados.
 * Modo servidor: calculado pelo backend (COUNT/GROUP BY no banco).
 */

const doCadastro = (documentos, campo, valor) =>
  documentos.filter((d) => d[campo] === valor).sort((a, b) => b.recebidoEm.localeCompare(a.recebidoEm))

/** Resumo leve, incluído nas listagens. */
export function calcularUso(documentos, campo, valor) {
  const docs = doCadastro(documentos, campo, valor)
  return { totalDocumentos: docs.length, ultimoDocumentoEm: docs[0]?.recebidoEm ?? null }
}

/** Resumo completo, exibido em "Consultar informações". */
export function detalharUso(documentos, campo, valor) {
  const docs = doCadastro(documentos, campo, valor)
  return {
    totalDocumentos: docs.length,
    ultimoDocumentoEm: docs[0]?.recebidoEm ?? null,
    porDepartamento: DEPARTAMENTOS.map((d) => ({
      sigla: d.sigla,
      nome: d.nome,
      cor: d.cor,
      quantidade: docs.filter((doc) => doc.departamento === d.sigla).length,
    })),
    recentes: docs.slice(0, 5).map((doc) => ({
      id: doc.id,
      numeroNf: doc.numeroNf,
      nome: doc.nomeFinal ?? doc.arquivoOriginal?.nome,
      recebidoEm: doc.recebidoEm,
      status: doc.status,
    })),
  }
}
