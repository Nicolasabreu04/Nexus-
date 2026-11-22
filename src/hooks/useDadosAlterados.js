import { useEffect, useRef } from 'react'
import { EVENTO_DADOS_ALTERADOS, colecaoDaChave } from '../services/api/mockDb.js'

/**
 * Chama `aoAlterar` quando alguma das coleções informadas muda — nesta aba
 * (evento interno) ou em outra aba do navegador (evento 'storage').
 *
 * @param {string[]} colecoes  Ex.: ['documentos', 'historico']
 * @param {() => void} aoAlterar
 */
export function useDadosAlterados(colecoes, aoAlterar) {
  const callbackRef = useRef(aoAlterar)
  const chave = colecoes.join(',')

  useEffect(() => {
    callbackRef.current = aoAlterar
  })

  useEffect(() => {
    if (!chave) return
    const observadas = new Set(chave.split(','))

    const nestaAba = (event) => {
      if (event.detail.colecoes.some((c) => observadas.has(c))) callbackRef.current()
    }
    const emOutraAba = (event) => {
      // event.key null = localStorage limpo inteiro em outra aba.
      const colecao = event.key === null ? null : colecaoDaChave(event.key)
      if (event.key === null || (colecao && observadas.has(colecao))) callbackRef.current()
    }

    window.addEventListener(EVENTO_DADOS_ALTERADOS, nestaAba)
    window.addEventListener('storage', emOutraAba)
    return () => {
      window.removeEventListener(EVENTO_DADOS_ALTERADOS, nestaAba)
      window.removeEventListener('storage', emOutraAba)
    }
  }, [chave])
}
