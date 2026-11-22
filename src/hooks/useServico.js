import { useCallback, useEffect, useState } from 'react'
import { useDadosAlterados } from './useDadosAlterados.js'

/**
 * Executa uma função assíncrona de serviço e expõe { dados, carregando, erro, recarregar }.
 * Ignora respostas que chegam depois de o componente sair da tela.
 *
 * @param {() => Promise<any>} carregarDados  Deve ser estável (função de módulo ou useCallback).
 * @param {{ recarregarQuando?: string[] }} opcoes
 *   recarregarQuando: coleções que, ao mudar (nesta ou em outra aba), fazem os dados
 *   serem buscados de novo em segundo plano — sem esconder o que já está na tela.
 */
export function useServico(carregarDados, { recarregarQuando = [] } = {}) {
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

  useDadosAlterados(recarregarQuando, () => setVersao((v) => v + 1))

  return { ...estado, recarregar }
}
