import { useEffect, useMemo, useState } from 'react'
import { useBlocker } from 'react-router'
import { toast } from 'sonner'
import { useAuth } from '../../hooks/useAuth.js'
import { useServico } from '../../hooks/useServico.js'
import { extensaoDoArquivo } from '../../models/arquivos.js'
import { VALORES_INICIAIS_NOTA, notaFiscalSchema } from '../../schemas/notaFiscalSchema.js'
import { ErroDeNegocio } from '../../services/api/erros.js'
import { listarDocumentos } from '../../services/documentosService.js'
import { listarFiliais } from '../../services/filiaisService.js'
import { listarFornecedores } from '../../services/fornecedoresService.js'
import { registrarLote } from '../../services/lotesService.js'
import { lerDocumentoFiscal } from '../../services/leituraDocumentoService.js'
import { obterModeloNomenclatura } from '../../services/nomenclaturaService.js'
import { baixarBlob } from '../../utils/download.js'
import { contarOrigens, montarPreenchimento, paraDadosDaNota } from '../../utils/leitura/preenchimento.js'
import {
  avisoFornecedorLongo,
  juntarSegmentos,
  montarSegmentosNomenclatura,
  padronizarFornecedor,
} from '../../utils/nomenclatura.js'

/** Limite de arquivos por lote (o mesmo da API: MAXIMO_ARQUIVOS_POR_LOTE). */
export const MAXIMO_POR_LOTE = 50

let proximoId = 0

/**
 * Notas em lote: várias notas de uma vez.
 *
 *   selecionar arquivos → leitura automática de cada um → conferência em lista
 *   → registrar as notas prontas → baixar ZIP com os arquivos renomeados
 *
 * Cada nota é independente: uma com problema não impede as outras.
 * A conferência humana continua obrigatória (confirmação antes de registrar).
 */
export function useLote() {
  const { usuario } = useAuth()
  const filiais = useServico(listarFiliais, { recarregarQuando: ['filiais'] })
  const fornecedores = useServico(listarFornecedores, { recarregarQuando: ['fornecedores'] })
  const documentos = useServico(listarDocumentos, { recarregarQuando: ['documentos'] })
  const layout = useServico(obterModeloNomenclatura, { recarregarQuando: ['nomenclatura'] })

  const [itens, setItens] = useState([])
  const [conferido, setConferido] = useState(false)
  const [registrando, setRegistrando] = useState(false)
  const [zip, setZip] = useState(null) // { blob, nome } do último lote registrado

  const carregado = Boolean(filiais.dados && fornecedores.dados && documentos.dados && layout.dados)
  const cadastros = { filiais: filiais.dados, fornecedores: fornecedores.dados, documentos: documentos.dados }

  // --- Leitura -----------------------------------------------------------------
  async function adicionarArquivos(arquivos) {
    const espaco = MAXIMO_POR_LOTE - itens.length
    if (arquivos.length > espaco) {
      toast.warning(`Limite de ${MAXIMO_POR_LOTE} notas por lote`, {
        description: `${arquivos.length - espaco} arquivo(s) ficaram de fora. Registre este lote e envie o restante em seguida.`,
      })
    }
    const novos = arquivos.slice(0, Math.max(0, espaco)).map((arquivo) => ({
      id: `item-${++proximoId}`,
      arquivo,
      extensao: extensaoDoArquivo(arquivo.name),
      estado: 'lendo',
      valores: { ...VALORES_INICIAIS_NOTA },
      origens: {},
      leitura: null,
      resultado: null,
    }))
    if (!novos.length) return
    setZip(null)
    setConferido(false)
    setItens((atuais) => [...atuais, ...novos])

    for (const item of novos) {
      let resultado
      try {
        resultado = await lerDocumentoFiscal(item.arquivo)
      } catch {
        resultado = { campos: {}, nomesFornecedor: [], avisos: ['Não foi possível ler o documento. Preencha os dados manualmente.'] }
      }
      const { campos, origens } = montarPreenchimento(resultado, cadastros)
      const valores = { ...VALORES_INICIAIS_NOTA }
      for (const [campo, valor] of Object.entries(campos)) {
        if (valor && campo in valores) valores[campo] = valor
      }
      atualizarItem(item.id, {
        estado: 'lido',
        valores,
        origens,
        leitura: {
          origem: item.extensao,
          tipoDocumento: resultado.tipoDocumento ?? null,
          chaveAcesso: resultado.chaveAcesso ?? null,
          avisos: resultado.avisos ?? [],
        },
      })
    }
  }

  function atualizarItem(id, alteracoes) {
    setItens((atuais) => atuais.map((item) => (item.id === id ? { ...item, ...alteracoes } : item)))
  }

  const salvarValores = (id, valores) => {
    setConferido(false)
    atualizarItem(id, { valores, conferidoManualmente: true })
  }
  const removerItem = (id) => setItens((atuais) => atuais.filter((item) => item.id !== id))

  // --- Situação de cada nota (derivada) ----------------------------------------
  const situacoes = useMemo(() => {
    const vistos = new Map()
    return itens.map((item) => {
      if (item.estado === 'lendo') return { item, situacao: 'lendo' }
      if (item.resultado) return { item, situacao: item.resultado.documento ? 'registrada' : 'falhou', ...item.resultado }

      const nomePadronizado = padronizarFornecedor(item.valores.fornecedor, fornecedores.dados ?? []).nomePadronizado
      const dados = paraDadosDaNota(item.valores, nomePadronizado)
      const segmentos = montarSegmentosNomenclatura(dados, layout.dados ?? undefined)
      const nomePrevisto = juntarSegmentos(segmentos, item.extensao, layout.dados ?? undefined)
      const validacao = notaFiscalSchema.safeParse(item.valores)
      const erros = validacao.success ? [] : validacao.error.issues.map((issue) => issue.message)
      const avisoFornecedor = avisoFornecedorLongo(nomePadronizado)
      if (avisoFornecedor) erros.push(avisoFornecedor)

      // Duplicidade: com notas já registradas e com as anteriores deste mesmo lote.
      const chave = item.leitura?.chaveAcesso
      const identificacoes = [
        `arquivo:${item.arquivo.name}:${item.arquivo.size}`,
        chave && `chave:${chave}`,
        dados.numeroNf && nomePadronizado && `nf:${dados.numeroNf}:${nomePadronizado}`,
      ].filter(Boolean)
      const registrada = documentos.dados?.find(
        (d) => (chave && d.chaveAcesso === chave) || (d.numeroNf === dados.numeroNf && d.fornecedor === nomePadronizado),
      )
      const repetidaNoLote = identificacoes.map((i) => vistos.get(i)).find(Boolean)
      for (const i of identificacoes) if (!vistos.has(i)) vistos.set(i, item.arquivo.name)

      const duplicidade = registrada
        ? `Já registrada no sistema (${registrada.nomeFinal ?? `NF ${registrada.numeroNf}`}).`
        : repetidaNoLote
          ? `Mesma nota do arquivo ${repetidaNoLote}, neste lote.`
          : null
      const situacao = duplicidade ? 'duplicada' : erros.length ? 'incompleta' : 'pronta'
      return { item, situacao, nomePadronizado, dados, nomePrevisto, erros, duplicidade }
    })
  }, [itens, fornecedores.dados, documentos.dados, layout.dados])

  const contagem = situacoes.reduce((total, { situacao }) => ({ ...total, [situacao]: (total[situacao] ?? 0) + 1 }), {})
  const prontas = situacoes.filter((s) => s.situacao === 'pronta')
  const lendo = (contagem.lendo ?? 0) > 0
  const finalizado = itens.length > 0 && situacoes.every((s) => s.situacao === 'registrada' || s.situacao === 'falhou')

  // --- Registro e ZIP ------------------------------------------------------------
  async function registrarProntas() {
    if (!conferido || !prontas.length) return
    setRegistrando(true)
    try {
      const envio = prontas.map(({ item, dados }) => ({
        arquivo: item.arquivo,
        dados: {
          ...dados,
          chaveAcesso: item.leitura?.chaveAcesso ?? null,
          origemDados: Object.keys(item.origens).length ? item.extensao : 'manual',
          leituraAutomatica: Object.keys(item.origens).length ? contarOrigens(item.origens) : null,
        },
      }))
      const { resultados, zip: pacote } = await registrarLote(envio, usuario.nome)
      resultados.forEach((resultado, indice) => {
        const { item } = prontas[indice]
        atualizarItem(item.id, {
          resultado: resultado.documento ? { documento: resultado.documento } : { erroRegistro: resultado.erro },
        })
      })
      documentos.recarregar()

      const registradas = resultados.filter((r) => r.documento).length
      if (pacote) {
        setZip(pacote)
        baixarBlob(pacote.nome, pacote.blob)
        toast.success(`${registradas} nota(s) registrada(s) e renomeada(s)`, {
          description: `O download de ${pacote.nome} começou.`,
        })
      } else {
        toast.error('Nenhuma nota pôde ser registrada.')
      }
    } catch (erro) {
      toast.error('Não foi possível registrar o lote', {
        description: erro instanceof ErroDeNegocio ? erro.message : 'Tente novamente em instantes.',
      })
    } finally {
      setRegistrando(false)
    }
  }

  const baixarZipNovamente = () => zip && baixarBlob(zip.nome, zip.blob)

  function novoLote() {
    setItens([])
    setZip(null)
    setConferido(false)
  }

  // --- Proteção contra perda de dados -------------------------------------------
  const emAndamento = itens.length > 0 && !finalizado
  const bloqueioNavegacao = useBlocker(
    ({ currentLocation, nextLocation }) =>
      emAndamento && !registrando && currentLocation.pathname !== nextLocation.pathname,
  )
  useEffect(() => {
    if (!emAndamento) return
    const avisar = (event) => event.preventDefault()
    window.addEventListener('beforeunload', avisar)
    return () => window.removeEventListener('beforeunload', avisar)
  }, [emAndamento])

  return {
    carregado,
    itens,
    situacoes,
    contagem,
    prontas,
    lendo,
    finalizado,
    conferido,
    setConferido,
    registrando,
    zip,
    filiais,
    fornecedores,
    adicionarArquivos,
    salvarValores,
    removerItem,
    registrarProntas,
    baixarZipNovamente,
    novoLote,
    bloqueioNavegacao,
  }
}
