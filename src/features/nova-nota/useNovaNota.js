import { useCallback, useEffect, useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm, useWatch } from 'react-hook-form'
import { useBlocker } from 'react-router'
import { toast } from 'sonner'
import { useAuth } from '../../hooks/useAuth.js'
import { useServico } from '../../hooks/useServico.js'
import { extensaoDoArquivo } from '../../models/arquivos.js'
import { VALORES_INICIAIS_NOTA, notaFiscalSchema } from '../../schemas/notaFiscalSchema.js'
import { ErroDeNegocio } from '../../services/api/erros.js'
import { listarDocumentos, registrarDocumento } from '../../services/documentosService.js'
import { listarFiliais } from '../../services/filiaisService.js'
import { listarFornecedores } from '../../services/fornecedoresService.js'
import { lerDocumentoFiscal } from '../../services/leituraDocumentoService.js'
import { obterModeloNomenclatura } from '../../services/nomenclaturaService.js'
import { brParaIso } from '../../utils/datas.js'
import { decomporChaveAcesso } from '../../utils/leitura/chaveAcesso.js'
import { sugerirPeloHistorico } from '../../utils/leitura/historico.js'
import { normalizarCnpj, somenteDigitos } from '../../utils/masks.js'
import {
  juntarSegmentos,
  montarPastaDestino,
  montarSegmentosNomenclatura,
  normalizarSegmento,
  padronizarFornecedor,
} from '../../utils/nomenclatura.js'
import { validarCnpj } from '../../utils/validators.js'

/** Converte os valores do formulário (texto) para o formato usado na nomenclatura e no registro. */
function paraDadosDaNota(valores, nomePadronizado) {
  return {
    cnpjEmitente: normalizarCnpj(valores.cnpjEmitente) || null,
    cnpjDestinatario: normalizarCnpj(valores.cnpjDestinatario) || null,
    numeroNf: somenteDigitos(valores.numeroNf),
    filial: valores.filial,
    fornecedor: nomePadronizado,
    departamento: valores.departamento,
    tipoReferencia: valores.tipoReferencia,
    numeroReferencia: somenteDigitos(valores.numeroReferencia),
    pagamento: valores.pagamento,
    dataEmissao: brParaIso(valores.dataEmissao),
    vencimento: brParaIso(valores.vencimento),
  }
}

/** Procura um cadastro (filial ou fornecedor) pelo CNPJ. */
function buscarPorCnpj(lista, cnpj) {
  if (!cnpj) return null
  const normalizado = normalizarCnpj(cnpj)
  return lista?.find((item) => item.cnpj && normalizarCnpj(item.cnpj) === normalizado) ?? null
}

/**
 * Procura um fornecedor cadastrado pelos nomes lidos da nota (fantasia, razão social).
 * Aceita o nome exato ou um nome que comece pelo nome padronizado do cadastro
 * ('FRAPORT BRASIL S.A.' → FRAPORT).
 */
function buscarFornecedorPorNome(lista, nomes) {
  for (const nome of nomes) {
    const normalizado = normalizarSegmento(nome)
    const encontrado = lista?.find(
      (f) =>
        f.ativo &&
        (normalizarSegmento(f.nome) === normalizado || normalizado.startsWith(f.nomePadronizado)),
    )
    if (encontrado) return encontrado
  }
  return null
}

/** Compara o que foi digitado com o que está gravado na chave de acesso. */
function verificarDivergencias(chaveAcesso, valores) {
  if (!chaveAcesso) return []
  const chave = decomporChaveAcesso(chaveAcesso)
  const divergencias = []
  if (valores.numeroNf && somenteDigitos(valores.numeroNf) !== chave.numeroNf) {
    divergencias.push(`O número da NF informado difere da chave de acesso (NF ${chave.numeroNf}).`)
  }
  if (validarCnpj(valores.cnpjEmitente) && normalizarCnpj(valores.cnpjEmitente) !== normalizarCnpj(chave.cnpjEmitente)) {
    divergencias.push(`O CNPJ do emitente informado difere da chave de acesso (${chave.cnpjEmitente}).`)
  }
  return divergencias
}

/**
 * Estado e regras do fluxo "Nova Nota Fiscal":
 * upload → leitura automática → identificação/classificação → revisão → sucesso.
 * Os componentes de etapa apenas exibem o que este hook fornece.
 */
export function useNovaNota() {
  const { usuario } = useAuth()
  const filiais = useServico(listarFiliais, { recarregarQuando: ['filiais'] })
  const fornecedores = useServico(listarFornecedores, { recarregarQuando: ['fornecedores'] })
  const documentos = useServico(listarDocumentos, { recarregarQuando: ['documentos'] })
  /** Layout de renomeação vigente (Configurações). */
  const layout = useServico(obterModeloNomenclatura, { recarregarQuando: ['nomenclatura'] })

  const [etapa, setEtapa] = useState('upload')
  const [arquivo, setArquivo] = useState(null)
  const [documentoRegistrado, setDocumentoRegistrado] = useState(null)
  const [processando, setProcessando] = useState(false)
  /** Resultado da identificação automática por CNPJ: undefined = não consultado. */
  const [identificacao, setIdentificacao] = useState({ emitente: undefined, destinatario: undefined })
  /** Resultado da leitura automática do arquivo atual (null = ainda não lido). */
  const [leitura, setLeitura] = useState(null)
  const [lendo, setLendo] = useState(false)
  /** Confirmação, na revisão, de que os dados automáticos foram conferidos. */
  const [conferido, setConferido] = useState(false)

  const form = useForm({
    resolver: zodResolver(notaFiscalSchema),
    mode: 'onTouched',
    defaultValues: VALORES_INICIAIS_NOTA,
  })

  // --- Prévia em tempo real ---------------------------------------------------
  const valores = useWatch({ control: form.control })
  const { nomePadronizado, cadastro: fornecedorCadastrado } = padronizarFornecedor(
    valores.fornecedor,
    fornecedores.dados ?? [],
  )
  const dados = paraDadosDaNota(valores, nomePadronizado)
  const extensao = arquivo ? extensaoDoArquivo(arquivo.name) : 'pdf'
  const modeloNomenclatura = layout.dados ?? undefined
  const segmentos = montarSegmentosNomenclatura(dados, modeloNomenclatura)
  const nomenclaturaCompleta = segmentos.every((segmento) => segmento.valor)
  const nomeFinal = nomenclaturaCompleta ? juntarSegmentos(segmentos, extensao, modeloNomenclatura) : null
  const pastaDestino = montarPastaDestino(dados)

  // --- Origem de cada campo: só vale enquanto o usuário não alterar o valor ------
  const origemCampos = Object.fromEntries(
    Object.entries(leitura?.origens ?? {})
      .filter(([campo, { valor }]) => valores[campo] === valor)
      .map(([campo, { origem }]) => [campo, origem]),
  )
  const divergencias = verificarDivergencias(leitura?.chaveAcesso, valores)
  const totalAutomaticos = Object.keys(leitura?.origens ?? {}).length

  // --- Identificação automática por CNPJ (simulada a partir dos cadastros) -----
  const identificarEmitente = useCallback(
    (cnpj) => {
      if (!validarCnpj(cnpj)) return setIdentificacao((atual) => ({ ...atual, emitente: undefined }))
      const encontrado = buscarPorCnpj(fornecedores.dados, cnpj)
      setIdentificacao((atual) => ({ ...atual, emitente: encontrado }))
      if (encontrado) form.setValue('fornecedor', encontrado.nome, { shouldValidate: true, shouldDirty: true })
    },
    [fornecedores.dados, form],
  )

  const identificarDestinatario = useCallback(
    (cnpj) => {
      if (!validarCnpj(cnpj)) return setIdentificacao((atual) => ({ ...atual, destinatario: undefined }))
      const encontrada = buscarPorCnpj(filiais.dados, cnpj)
      setIdentificacao((atual) => ({ ...atual, destinatario: encontrada }))
      if (encontrada) form.setValue('filial', encontrada.sigla, { shouldValidate: true, shouldDirty: true })
    },
    [filiais.dados, form],
  )

  // --- Leitura automática -------------------------------------------------------
  /**
   * Preenche o formulário com o que foi lido do documento e, para os campos que a
   * nota não traz (departamento, filial, pagamento…), com sugestões do histórico.
   * Cada valor automático é registrado em `origens` para ser destacado na tela.
   */
  function aplicarLeitura(resultado) {
    const campos = { ...resultado.campos }
    const origens = {}

    const fornecedorPorCnpj = buscarPorCnpj(fornecedores.dados, campos.cnpjEmitente)
    const fornecedor = fornecedorPorCnpj ?? buscarFornecedorPorNome(fornecedores.dados, resultado.nomesFornecedor)
    if (fornecedor) campos.fornecedor = fornecedor.nome

    const filialPorCnpj = buscarPorCnpj(filiais.dados, campos.cnpjDestinatario)
    if (filialPorCnpj) campos.filial = filialPorCnpj.sigla

    for (const [campo, valor] of Object.entries(campos)) {
      if (valor) origens[campo] = { origem: 'documento', valor }
    }

    const fornecedorNomenclatura = padronizarFornecedor(campos.fornecedor, fornecedores.dados ?? []).nomePadronizado
    const historico = sugerirPeloHistorico(documentos.dados ?? [], fornecedorNomenclatura)
    for (const [campo, valor] of Object.entries(historico?.sugestoes ?? {})) {
      if (!valor || campos[campo]) continue
      // Número de contrato só faz sentido se a referência atual também for contrato.
      if (campo === 'numeroReferencia' && campos.tipoReferencia !== 'CTT') continue
      campos[campo] = valor
      origens[campo] = { origem: 'historico', valor }
    }

    form.reset(VALORES_INICIAIS_NOTA)
    for (const [campo, valor] of Object.entries(campos)) {
      if (valor && campo in VALORES_INICIAIS_NOTA) {
        form.setValue(campo, valor, { shouldDirty: true, shouldTouch: true, shouldValidate: true })
      }
    }

    setIdentificacao({
      emitente: validarCnpj(campos.cnpjEmitente ?? '') ? fornecedorPorCnpj : undefined,
      destinatario: validarCnpj(campos.cnpjDestinatario ?? '') ? filialPorCnpj : undefined,
    })
    setLeitura({
      arquivo,
      origem: resultado.origem,
      tipoDocumento: resultado.tipoDocumento,
      chaveAcesso: resultado.chaveAcesso,
      avisos: resultado.avisos,
      origens,
      historico: historico && { ...historico.base, fornecedor: fornecedorNomenclatura },
    })
  }

  /** Avança para os dados; lê o documento apenas se ele ainda não foi lido. */
  async function irParaDados() {
    if (leitura?.arquivo === arquivo) return setEtapa('dados')
    setLendo(true)
    try {
      aplicarLeitura(await lerDocumentoFiscal(arquivo))
    } catch {
      aplicarLeitura({
        origem: extensao,
        tipoDocumento: null,
        campos: {},
        nomesFornecedor: [],
        chaveAcesso: null,
        avisos: ['Não foi possível ler o documento. Preencha os dados manualmente.'],
      })
    } finally {
      setLendo(false)
    }
    setEtapa('dados')
  }

  // --- Navegação entre etapas ---------------------------------------------------
  const selecionarArquivo = (novoArquivo) => setArquivo(novoArquivo)
  const removerArquivo = () => setArquivo(null)
  const voltarParaUpload = () => setEtapa('upload')
  const voltarParaDados = () => setEtapa('dados')
  /** Valida tudo; se houver erro, foca o primeiro campo inválido. */
  const irParaRevisao = form.handleSubmit(() => {
    setConferido(false)
    setEtapa('revisao')
  })

  async function confirmarProcessamento() {
    if (totalAutomaticos > 0 && !conferido) return
    setProcessando(true)
    try {
      const documento = await registrarDocumento({
        dados: {
          ...paraDadosDaNota(form.getValues(), nomePadronizado),
          chaveAcesso: leitura?.chaveAcesso ?? null,
          origemDados: totalAutomaticos > 0 ? leitura.origem : 'manual',
          leituraAutomatica:
            totalAutomaticos > 0
              ? {
                  camposLidos: Object.values(leitura.origens).filter((o) => o.origem === 'documento').length,
                  camposSugeridos: Object.values(leitura.origens).filter((o) => o.origem === 'historico').length,
                }
              : null,
        },
        arquivo: { nome: arquivo.name, extensao, tamanho: arquivo.size },
        responsavel: usuario.nome,
      })
      setDocumentoRegistrado(documento)
      setEtapa('sucesso')
      documentos.recarregar()
      toast.success('Documento classificado e organizado com sucesso.', { description: documento.nomeFinal })
    } catch (erro) {
      toast.error('Não foi possível processar o documento', {
        description: erro instanceof ErroDeNegocio ? erro.message : 'Tente novamente em instantes.',
      })
    } finally {
      setProcessando(false)
    }
  }

  function reiniciar() {
    form.reset(VALORES_INICIAIS_NOTA)
    setArquivo(null)
    setDocumentoRegistrado(null)
    setIdentificacao({ emitente: undefined, destinatario: undefined })
    setLeitura(null)
    setConferido(false)
    setEtapa('upload')
  }

  // --- Proteção contra perda de dados -------------------------------------------
  const emAndamento = etapa !== 'sucesso' && (arquivo !== null || form.formState.isDirty)

  const bloqueioNavegacao = useBlocker(
    ({ currentLocation, nextLocation }) =>
      emAndamento && !processando && currentLocation.pathname !== nextLocation.pathname,
  )

  useEffect(() => {
    if (!emAndamento) return
    const avisar = (event) => event.preventDefault()
    window.addEventListener('beforeunload', avisar)
    return () => window.removeEventListener('beforeunload', avisar)
  }, [emAndamento])

  return {
    etapa,
    arquivo,
    form,
    filiais,
    fornecedores,
    identificacao,
    identificarEmitente,
    identificarDestinatario,
    leitura,
    lendo,
    origemCampos,
    divergencias,
    totalAutomaticos,
    conferido,
    setConferido,
    previa: {
      segmentos,
      extensao,
      nomeFinal,
      pastaDestino,
      separador: modeloNomenclatura?.separador ?? '-',
      nomePadronizado,
      fornecedorCadastrado,
      valido: form.formState.isValid && nomenclaturaCompleta && Boolean(layout.dados),
    },
    documentoRegistrado,
    processando,
    bloqueioNavegacao,
    selecionarArquivo,
    removerArquivo,
    irParaDados,
    voltarParaUpload,
    voltarParaDados,
    irParaRevisao,
    confirmarProcessamento,
    reiniciar,
  }
}
