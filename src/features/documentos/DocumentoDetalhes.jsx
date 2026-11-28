import { useCallback, useState } from 'react'
import { Check, CircleAlert, ClipboardCheck, Copy, Download, FileText, FolderOpen, History, Send, TriangleAlert } from 'lucide-react'
import { toast } from 'sonner'
import { Link } from 'react-router'
import { DepartamentoTag } from '../../components/documentos/DepartamentoTag.jsx'
import { StatusBadge } from '../../components/documentos/StatusBadge.jsx'
import { IconeOperacao } from '../../components/historico/IconeOperacao.jsx'
import { Button } from '../../components/ui/Button.jsx'
import { Modal } from '../../components/ui/Modal.jsx'
import { Skeleton } from '../../components/ui/Skeleton.jsx'
import { useCopiar } from '../../hooks/useCopiar.js'
import { useServico } from '../../hooks/useServico.js'
import { DEPARTAMENTOS } from '../../models/departamentos.js'
import { OPERACOES } from '../../models/eventos.js'
import { FORMAS_PAGAMENTO, TIPOS_REFERENCIA } from '../../models/referencias.js'
import { MODO_API } from '../../services/api/modo.js'
import { listarEventosDoDocumento } from '../../services/historicoService.js'
import { baixarArquivoDocumento } from '../../services/remoto/index.js'
import { baixarBlob } from '../../utils/download.js'
import { cn } from '../../utils/cn.js'
import { descreverVencimento, formatarData, formatarDataHora, formatarTamanho } from '../../utils/formatters.js'
import { formatarChaveAcesso } from '../../utils/leitura/chaveAcesso.js'
import { mascararCnpj } from '../../utils/masks.js'

const ABAS = [
  { valor: 'detalhes', rotulo: 'Detalhes' },
  { valor: 'informacoes', rotulo: 'Informações e rastreabilidade' },
]

const ORIGEM_DOS_DADOS = {
  xml: 'Leitura automática do XML, conferida pelo usuário',
  pdf: 'Leitura automática do PDF, conferida pelo usuário',
  manual: 'Digitação manual',
}

function Item({ rotulo, children, mono = false, className }) {
  return (
    <div className={cn('min-w-0', className)}>
      <dt className="text-xs text-fg-muted">{rotulo}</dt>
      <dd className={cn('mt-0.5 break-words text-[13px] font-medium text-fg', mono && 'font-mono')}>{children}</dd>
    </div>
  )
}

const naoInformado = <span className="font-normal text-fg-subtle">Não informado</span>

function AbaDetalhes({ documento, filial, fornecedor }) {
  const { copiado, copiar } = useCopiar()
  const departamento = DEPARTAMENTOS.find((d) => d.sigla === documento.departamento)
  const referencia = TIPOS_REFERENCIA.find((t) => t.sigla === documento.tipoReferencia)
  const pagamento = FORMAS_PAGAMENTO.find((p) => p.sigla === documento.pagamento)

  return (
    <div className="space-y-4">
      {documento.nomeFinal ? (
        <div className="rounded-lg border border-line bg-surface-muted/60 p-3.5">
          <p className="text-xs font-medium text-fg-muted">Nome final do documento</p>
          <div className="mt-1 flex items-start gap-2">
            <FileText className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
            <p className="min-w-0 flex-1 break-all font-mono text-[13px] font-semibold text-fg">{documento.nomeFinal}</p>
            <Button variant="ghost" size="icon" onClick={() => copiar(documento.nomeFinal)} aria-label="Copiar nome">
              {copiado ? <Check /> : <Copy />}
            </Button>
          </div>
          <p className="mt-1.5 flex items-center gap-2 font-mono text-xs text-fg-muted">
            <FolderOpen className="size-3.5 shrink-0" aria-hidden="true" />
            {documento.pastaDestino}
          </p>
        </div>
      ) : (
        <div className="rounded-lg border border-warning/30 bg-warning-soft p-3.5 text-[13px] text-warning-fg">
          A nomenclatura ainda não foi gerada: faltam informações obrigatórias para renomear este documento.
        </div>
      )}

      {documento.observacao && (
        <p role="alert" className="flex items-start gap-2 rounded-lg bg-danger-soft p-3.5 text-[13px] font-medium text-danger-fg">
          <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          {documento.observacao}
        </p>
      )}

      <dl className="grid gap-x-6 gap-y-3.5 sm:grid-cols-2 lg:grid-cols-3">
        <Item rotulo="Status">
          <StatusBadge status={documento.status} />
        </Item>
        <Item rotulo="Número da NF" mono>
          {documento.numeroNf}
        </Item>
        <Item rotulo="Filial">
          {documento.filial}
          {filial && <span className="font-normal text-fg-muted"> — {filial.nome}</span>}
        </Item>
        <Item rotulo="Fornecedor">
          {fornecedor?.nome ?? documento.fornecedor}
          <span className="font-mono text-xs font-normal text-fg-muted"> ({documento.fornecedor})</span>
        </Item>
        <Item rotulo="Departamento">
          <span className="inline-flex items-center gap-1.5">
            <DepartamentoTag sigla={documento.departamento} />
            <span className="font-normal text-fg-muted">— {departamento?.nome}</span>
          </span>
        </Item>
        <Item rotulo={referencia?.rotuloNumero ?? 'Referência'} mono>
          {documento.numeroReferencia ? `${documento.tipoReferencia}${documento.numeroReferencia}` : naoInformado}
        </Item>
        <Item rotulo="Forma de pagamento">{pagamento ? `${pagamento.sigla} — ${pagamento.nome}` : naoInformado}</Item>
        <Item rotulo="Data de emissão">{documento.dataEmissao ? formatarData(documento.dataEmissao) : naoInformado}</Item>
        <Item rotulo="Vencimento">
          {documento.vencimento ? (
            <>
              {formatarData(documento.vencimento)}
              <span className="font-normal text-fg-muted"> · {descreverVencimento(documento.vencimento)}</span>
            </>
          ) : (
            naoInformado
          )}
        </Item>
      </dl>
    </div>
  )
}

function LinhaDoTempoDocumento({ documentoId }) {
  const carregar = useCallback(() => listarEventosDoDocumento(documentoId), [documentoId])
  const { dados: eventos } = useServico(carregar, { recarregarQuando: ['historico'] })

  if (!eventos) {
    return (
      <div className="space-y-3">
        <Skeleton className="h-10" />
        <Skeleton className="h-10" />
      </div>
    )
  }

  return (
    <ol className="space-y-0">
      {eventos.map((evento, indice) => (
        <li key={evento.id} className="relative flex gap-3 pb-4 last:pb-0">
          {indice < eventos.length - 1 && (
            <span className="absolute left-3 top-7 h-[calc(100%-1.75rem)] w-px bg-line" aria-hidden="true" />
          )}
          <IconeOperacao operacao={evento.operacao} resultado={evento.resultado} size="sm" />
          <div className="min-w-0 flex-1 pt-0.5">
            <p className="text-[13px] font-medium text-fg">
              {OPERACOES[evento.operacao]?.rotulo ?? evento.operacao}
              <span className="ml-2 text-xs font-normal tabular-nums text-fg-muted">{formatarDataHora(evento.ocorridoEm)}</span>
            </p>
            <p className="text-xs text-fg-muted">
              {evento.detalhe} · {evento.responsavel}
            </p>
          </div>
        </li>
      ))}
    </ol>
  )
}

function AbaInformacoes({ documento }) {
  const arquivo = documento.arquivoOriginal

  return (
    <div className="space-y-5">
      <dl className="grid gap-x-6 gap-y-3.5 sm:grid-cols-2">
        <Item rotulo="Documento original" className="sm:col-span-2">
          <span className="break-all">{arquivo?.nome}</span>
          {arquivo && (
            <span className="font-normal text-fg-muted">
              {' '}
              · {arquivo.extensao.toUpperCase()} · {formatarTamanho(arquivo.tamanho)}
            </span>
          )}
        </Item>
        <Item rotulo="CNPJ do emitente" mono>
          {documento.cnpjEmitente ? mascararCnpj(documento.cnpjEmitente) : naoInformado}
        </Item>
        <Item rotulo="CNPJ do destinatário" mono>
          {documento.cnpjDestinatario ? mascararCnpj(documento.cnpjDestinatario) : naoInformado}
        </Item>
        <Item rotulo="Chave de acesso" mono className="sm:col-span-2">
          {documento.chaveAcesso ? formatarChaveAcesso(documento.chaveAcesso) : naoInformado}
        </Item>
        <Item rotulo="Origem dos dados" className="sm:col-span-2">
          {ORIGEM_DOS_DADOS[documento.origemDados] ?? 'Registro demonstrativo (dados de exemplo)'}
        </Item>
        <Item rotulo="Recebido em">{formatarDataHora(documento.recebidoEm)}</Item>
        <Item rotulo="Processado em">{documento.processadoEm ? formatarDataHora(documento.processadoEm) : naoInformado}</Item>
        <Item rotulo="Responsável">{documento.responsavel ?? naoInformado}</Item>
        <Item rotulo="Pasta de destino" mono>
          {documento.pastaDestino}
        </Item>
        <Item rotulo="Layout de renomeação">
          {documento.nomeFinal ? `Versão ${documento.versaoNomenclatura ?? 1}` : naoInformado}
        </Item>
      </dl>

      <section aria-labelledby="linha-do-tempo-documento">
        <h3 id="linha-do-tempo-documento" className="mb-3 text-[11px] font-semibold uppercase tracking-wider text-fg-subtle">
          Linha do tempo do documento
        </h3>
        <LinhaDoTempoDocumento documentoId={documento.id} />
      </section>
    </div>
  )
}

function Conteudo({ documento, aba, onAba, filial, fornecedor }) {
  return (
    <div className="pb-1">
      <div role="tablist" aria-label="Seções do documento" className="mb-4 flex gap-1 border-b border-line">
        {ABAS.map((item) => (
          <button
            key={item.valor}
            type="button"
            role="tab"
            id={`aba-${item.valor}`}
            aria-selected={aba === item.valor}
            aria-controls={`painel-${item.valor}`}
            onClick={() => onAba(item.valor)}
            className={cn(
              '-mb-px border-b-2 px-3 py-2 text-[13px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-primary/25',
              aba === item.valor ? 'border-primary text-fg' : 'border-transparent text-fg-muted hover:text-fg',
            )}
          >
            {item.rotulo}
          </button>
        ))}
      </div>
      <div role="tabpanel" id={`painel-${aba}`} aria-labelledby={`aba-${aba}`}>
        {aba === 'detalhes' ? (
          <AbaDetalhes documento={documento} filial={filial} fornecedor={fornecedor} />
        ) : (
          <AbaInformacoes documento={documento} />
        )}
      </div>
    </div>
  )
}

/** Botões do rodapé conforme a situação do documento (ciclo de vida). */
function AcoesDoStatus({ documento, onAcao, onEnviarConferencia, onFechar }) {
  switch (documento.status) {
    case 'pendente':
      return (
        <>
          <Button variant="secondary" onClick={() => onEnviarConferencia(documento)}>
            <Send />
            Enviar para conferência
          </Button>
          <Button onClick={() => onAcao('conferir', documento)}>
            <ClipboardCheck />
            Conferir e classificar
          </Button>
        </>
      )
    case 'em_conferencia':
      return (
        <>
          <Button variant="secondary" onClick={() => onAcao('inconsistencia', documento)}>
            <TriangleAlert />
            Registrar inconsistência
          </Button>
          <Button onClick={() => onAcao('conferir', documento)}>
            <ClipboardCheck />
            Conferir e classificar
          </Button>
        </>
      )
    case 'inconsistente':
      return (
        <Button onClick={() => onAcao('conferir', documento)}>
          <ClipboardCheck />
          Corrigir e classificar
        </Button>
      )
    default:
      return (
        <Button variant="secondary" onClick={onFechar}>
          Fechar
        </Button>
      )
  }
}

/** Modo servidor: baixa o arquivo como está guardado (já renomeado). */
function BaixarArquivo({ documento }) {
  const [baixando, setBaixando] = useState(false)
  if (!MODO_API || !documento.arquivoDisponivel) return null

  async function baixar() {
    setBaixando(true)
    try {
      const { blob, nome } = await baixarArquivoDocumento(documento.id)
      baixarBlob(nome, blob)
    } catch (erro) {
      toast.error('Não foi possível baixar o arquivo', { description: erro.message })
    } finally {
      setBaixando(false)
    }
  }

  return (
    <Button variant="secondary" onClick={baixar} loading={baixando}>
      {!baixando && <Download />}
      Baixar arquivo
    </Button>
  )
}

/** Painel (modal) com os detalhes e a rastreabilidade de um documento. */
export function DocumentoDetalhes({ documento, aba, onAba, onFechar, onAcao, onEnviarConferencia, filial, fornecedor }) {
  return (
    <Modal
      open={Boolean(documento)}
      onClose={onFechar}
      size="lg"
      title={documento ? `Nota fiscal ${documento.numeroNf}` : ''}
      description={documento ? `${fornecedor?.nome ?? documento.fornecedor} · Recebida em ${formatarDataHora(documento.recebidoEm)}` : ''}
      footer={
        documento && (
          <>
            <Link
              to={`/historico?q=${documento.numeroNf}&periodo=tudo`}
              className="mr-auto inline-flex h-9 items-center gap-2 rounded-md px-3 text-sm font-medium text-fg-muted transition-colors hover:bg-surface-muted hover:text-fg focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-primary/25"
            >
              <History className="size-4" aria-hidden="true" />
              Ver no histórico
            </Link>
            <BaixarArquivo documento={documento} />
            <AcoesDoStatus
              documento={documento}
              onAcao={onAcao}
              onEnviarConferencia={onEnviarConferencia}
              onFechar={onFechar}
            />
          </>
        )
      }
    >
      {documento && <Conteudo documento={documento} aba={aba} onAba={onAba} filial={filial} fornecedor={fornecedor} />}
    </Modal>
  )
}
