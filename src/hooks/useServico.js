import { useCallback, useEffect, useState } from 'react'

/**
 * Executa uma função assíncrona de serviço e expõe { dados, carregando, erro, recarregar }.
 * Ignora respostas que chegam depois de o componente sair da tela.
 *
 * @param {() => Promise<any>} carregarDados  Deve ser estável (função de módulo ou useCallback).
 */
export function useServico(carregarDados) {
  const [versao, setVersao] = useState(0)
  const [estado, setEstado] = useState({ dados: null, erro: null, carregando: true })

  useEffect(() => {
    let ativo = true
    carregarDados().then(
      (dados) => ativo && setEstado({ dados, erro: null, carregando: false }),
      (erro) => ativo && setEstado({ dados: null, erro, carregando: false }),
    )
    return () => {
      ativo = false
    }
  }, [carregarDados, versao])

  const recarregar = useCallback(() => {
    setEstado((atual) => ({ ...atual, carregando: true }))
    setVersao((v) => v + 1)
  }, [])

  return { ...estado, recarregar }
}
