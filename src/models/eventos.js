import { addMilliseconds, addMinutes, min, parseISO } from 'date-fns'

/**
 * Histórico de processamento: cada operação feita com um documento vira um evento.
 * O evento guarda uma "fotografia" dos dados do documento no momento da operação
 * (como um log de auditoria): se o documento mudar depois, o histórico não muda.
 *
 * Formato (espelha a futura tabela de auditoria da API):
 * { id, ocorridoEm, operacao, resultado, detalhe, responsavel,
 *   documentoId, numeroNf, nomeDocumento, filial, departamento, fornecedor }
 */

export const OPERACOES = {
  recebimento: { rotulo: 'Recebimento do documento' },
  leitura_automatica: { rotulo: 'Leitura automática' },
  validacao: { rotulo: 'Validação dos dados' },
  envio_conferencia: { rotulo: 'Enviado para conferência' },
  classificacao: { rotulo: 'Classificação e renomeação' },
}

export const RESULTADOS = {
  sucesso: { rotulo: 'Concluído', tom: 'success' },
  pendente: { rotulo: 'Aguardando', tom: 'warning' },
  falha: { rotulo: 'Inconsistência', tom: 'danger' },
}

/** Operações executadas automaticamente pelo sistema (sem usuário). */
export const RESPONSAVEL_SISTEMA = 'Sistema NEXUS NF'

const ROTULO_ORIGEM = { xml: 'XML', pdf: 'PDF' }

/**
 * Cria um evento a partir do estado atual do documento.
 * `id` opcional: por padrão é determinístico (documento + operação), para que o
 * histórico inicial possa ser reconstruído sem duplicar eventos.
 */
export function criarEvento(documento, { id, operacao, ocorridoEm, responsavel, resultado, detalhe }) {
  return {
    id: id ?? `evt-${documento.id}-${operacao}`,
    ocorridoEm,
    operacao,
    resultado,
    detalhe,
    responsavel,
    documentoId: documento.id,
    numeroNf: documento.numeroNf,
    nomeDocumento: documento.nomeFinal ?? documento.arquivoOriginal?.nome ?? `NF ${documento.numeroNf}`,
    filial: documento.filial,
    departamento: documento.departamento,
    fornecedor: documento.fornecedor,
  }
}

/** Atraso determinístico (em minutos) derivado do número da NF — evita aleatoriedade nos dados de exemplo. */
const atrasoMinutos = (documento, minimo, maximo) =>
  minimo + (Number(documento.numeroNf.slice(-3)) % (maximo - minimo + 1))

/**
 * Reconstrói os eventos de um documento a partir do seu estado.
 * Usado para gerar o histórico inicial e ao registrar uma nova nota.
 *
 * @param {object} documento
 * @param {{ responsavelPadrao: string, agora?: Date }} opcoes
 * @returns {object[]} eventos em ordem cronológica
 */
export function eventosDoDocumento(documento, { responsavelPadrao, agora = new Date() }) {
  const recebido = parseISO(documento.recebidoEm)
  const depois = (minutos) => min([addMinutes(recebido, minutos), agora]).toISOString()
  const responsavel = documento.responsavel ?? responsavelPadrao
  const arquivo = documento.arquivoOriginal?.nome ?? '—'
  const viaSistema = Boolean(documento.origemDados)

  const eventos = [
    criarEvento(documento, {
      operacao: 'recebimento',
      ocorridoEm: documento.recebidoEm,
      responsavel,
      resultado: 'sucesso',
      detalhe: viaSistema ? `Enviado pela tela Nova Nota Fiscal (${arquivo})` : `Arquivo ${arquivo} recebido`,
    }),
  ]

  const formato = ROTULO_ORIGEM[documento.origemDados]
  if (formato) {
    const { camposLidos = 0, camposSugeridos = 0 } = documento.leituraAutomatica ?? {}
    eventos.push(
      criarEvento(documento, {
        operacao: 'leitura_automatica',
        ocorridoEm: addMilliseconds(recebido, 1).toISOString(),
        responsavel: RESPONSAVEL_SISTEMA,
        resultado: 'sucesso',
        detalhe:
          `${camposLidos} ${camposLidos === 1 ? 'campo lido' : 'campos lidos'} do ${formato}` +
          (camposSugeridos ? `, ${camposSugeridos} sugerido(s) pelo histórico ou cadastro` : '') +
          '; dados conferidos pelo usuário',
      }),
    )
  }

  if (documento.status === 'inconsistente') {
    eventos.push(
      criarEvento(documento, {
        operacao: 'validacao',
        ocorridoEm: depois(2),
        responsavel: RESPONSAVEL_SISTEMA,
        resultado: 'falha',
        detalhe: documento.observacao ?? 'Dados inconsistentes',
      }),
    )
  }

  if (documento.status === 'em_conferencia') {
    eventos.push(
      criarEvento(documento, {
        operacao: 'envio_conferencia',
        ocorridoEm: depois(atrasoMinutos(documento, 10, 90)),
        responsavel,
        resultado: 'pendente',
        detalhe: 'Aguardando conferência dos dados da nota',
      }),
    )
  }

  if (documento.status === 'processado' && documento.processadoEm) {
    eventos.push(
      criarEvento(documento, {
        operacao: 'classificacao',
        ocorridoEm: addMilliseconds(parseISO(documento.processadoEm), 2).toISOString(),
        responsavel,
        resultado: 'sucesso',
        detalhe: `Classificado em ${documento.pastaDestino}`,
      }),
    )
  }

  return eventos
}
