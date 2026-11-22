import { useCallback } from 'react'
import { useSearchParams } from 'react-router'

/**
 * Filtros guardados na URL (?status=pendente&filial=SSA…).
 * Vantagens: o link pode ser compartilhado, o "voltar" do navegador funciona
 * e outras telas podem abrir a lista já filtrada (ex.: pendências da Visão Geral).
 *
 * Qualquer alteração de filtro volta para a primeira página (remove ?pagina).
 *
 * @param {Record<string, string>} padroes  Chaves dos filtros e seus valores padrão.
 *   Deve ser uma constante de módulo (referência estável).
 */
export function useFiltrosUrl(padroes) {
  const [params, setParams] = useSearchParams()

  const filtros = Object.fromEntries(Object.entries(padroes).map(([chave, padrao]) => [chave, params.get(chave) || padrao]))
  const ativos = Object.entries(padroes).filter(([chave, padrao]) => (params.get(chave) || padrao) !== padrao).length

  /** Altera um ou mais parâmetros; valor vazio (ou igual ao padrão) remove da URL. */
  const definir = useCallback(
    (alteracoes, { historico = false } = {}) => {
      setParams(
        (anteriores) => {
          const proximos = new URLSearchParams(anteriores)
          for (const [chave, valor] of Object.entries(alteracoes)) {
            if (valor && valor !== padroes[chave]) proximos.set(chave, String(valor))
            else proximos.delete(chave)
          }
          const mudouFiltro = Object.keys(alteracoes).some((chave) => chave in padroes)
          if (mudouFiltro && !('pagina' in alteracoes)) proximos.delete('pagina')
          return proximos
        },
        { replace: !historico },
      )
    },
    [padroes, setParams],
  )

  const limpar = useCallback(() => {
    setParams(
      (anteriores) => {
        const proximos = new URLSearchParams(anteriores)
        for (const chave of Object.keys(padroes)) proximos.delete(chave)
        proximos.delete('pagina')
        return proximos
      },
      { replace: true },
    )
  }, [padroes, setParams])

  return { filtros, ativos, params, definir, limpar }
}
