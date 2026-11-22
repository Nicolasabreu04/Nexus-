/** Paginação no cliente. No backend: GET /recurso?pagina=…&porPagina=… */

export const TAMANHOS_PAGINA = [10, 20, 50]

/** Recorta a página atual; corrige páginas fora do intervalo (ex.: ?pagina=99). */
export function paginar(itens, paginaSolicitada, porPagina) {
  const totalPaginas = Math.max(1, Math.ceil(itens.length / porPagina))
  const pagina = Math.min(Math.max(1, paginaSolicitada || 1), totalPaginas)
  const inicio = (pagina - 1) * porPagina
  return { itens: itens.slice(inicio, inicio + porPagina), pagina, totalPaginas, inicio }
}
