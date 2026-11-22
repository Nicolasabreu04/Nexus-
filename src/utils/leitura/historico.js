/**
 * Sugestões de classificação a partir das notas já registradas do mesmo fornecedor.
 * Departamento, filial e pagamento não constam na nota fiscal — são decisões internas —,
 * mas costumam se repetir para um mesmo fornecedor.
 *
 * Regras (simples e explicáveis):
 *  - departamento: o mais frequente entre as notas do fornecedor;
 *  - tipo de referência e pagamento: os da nota mais recente;
 *  - número do contrato: repetido apenas se a nota mais recente for de contrato (CTT);
 *  - filial: sugerida apenas se as últimas notas foram todas para a mesma filial.
 */

const JANELA_FILIAL = 5

function maisFrequente(valores) {
  const contagem = new Map()
  for (const valor of valores) contagem.set(valor, (contagem.get(valor) ?? 0) + 1)
  return [...contagem.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null
}

/**
 * @param {object[]} documentos       Documentos registrados (qualquer ordem).
 * @param {string}   nomePadronizado  Fornecedor como aparece na nomenclatura (ex.: 'ENEL').
 * @returns {{ sugestoes: object, base: { numeroNf: string, recebidoEm: string, total: number } } | null}
 */
export function sugerirPeloHistorico(documentos, nomePadronizado) {
  if (!nomePadronizado) return null
  const anteriores = documentos
    .filter((d) => d.fornecedor === nomePadronizado && d.nomeFinal)
    .sort((a, b) => b.recebidoEm.localeCompare(a.recebidoEm))
  if (!anteriores.length) return null

  const [ultimo] = anteriores
  const recentes = anteriores.slice(0, JANELA_FILIAL)
  const filialUnica = recentes.every((d) => d.filial === ultimo.filial) && recentes.length >= 2

  return {
    sugestoes: {
      filial: filialUnica ? ultimo.filial : null,
      departamento: maisFrequente(anteriores.map((d) => d.departamento)),
      tipoReferencia: ultimo.tipoReferencia,
      numeroReferencia: ultimo.tipoReferencia === 'CTT' ? ultimo.numeroReferencia : null,
      pagamento: ultimo.pagamento,
    },
    base: { numeroNf: ultimo.numeroNf, recebidoEm: ultimo.recebidoEm, total: anteriores.length },
  }
}
