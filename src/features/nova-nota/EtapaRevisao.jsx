import { ArrowLeft, Check, CheckCheck, CircleAlert, Copy, FileText, FolderOpen, Info, ScanText } from 'lucide-react'
import { DepartamentoTag } from '../../components/documentos/DepartamentoTag.jsx'
import { Button } from '../../components/ui/Button.jsx'
import { Card, CardDescription, CardHeader, CardTitle } from '../../components/ui/Card.jsx'
import { useCopiar } from '../../hooks/useCopiar.js'
import { DEPARTAMENTOS } from '../../models/departamentos.js'
import { FORMAS_PAGAMENTO, TIPOS_REFERENCIA } from '../../models/referencias.js'
import { brParaIso } from '../../utils/datas.js'
import { descreverVencimento, formatarTamanho } from '../../utils/formatters.js'

function Item({ rotulo, children, destaque = false }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs text-fg-muted">{rotulo}</dt>
      <dd className={destaque ? 'mt-0.5 font-mono text-[13px] font-medium text-fg' : 'mt-0.5 text-[13px] font-medium text-fg'}>
        {children}
      </dd>
    </div>
  )
}

function Grupo({ titulo, children }) {
  return (
    <div className="px-5 py-4">
      <h4 className="mb-3 text-[11px] font-semibold uppercase tracking-wider text-fg-subtle">{titulo}</h4>
      <dl className="grid gap-x-6 gap-y-3.5 sm:grid-cols-2 lg:grid-cols-3">{children}</dl>
    </div>
  )
}

/** Etapa 3 — resumo para conferência e confirmação. */
export function EtapaRevisao({ nota }) {
  const { arquivo, previa, filiais, processando, leitura, totalAutomaticos, divergencias, conferido } = nota
  const exigeConferencia = totalAutomaticos > 0
  const valores = nota.form.getValues()
  const { copiado, copiar } = useCopiar()

  const filial = filiais.dados?.find((f) => f.sigla === valores.filial)
  const departamento = DEPARTAMENTOS.find((d) => d.sigla === valores.departamento)
  const referencia = TIPOS_REFERENCIA.find((t) => t.sigla === valores.tipoReferencia)
  const pagamento = FORMAS_PAGAMENTO.find((p) => p.sigla === valores.pagamento)

  return (
    <Card className="mx-auto max-w-4xl animate-fade-in overflow-hidden">
      <CardHeader>
        <div>
          <CardTitle className="text-base">Revise as informações</CardTitle>
          <CardDescription>Confira os dados antes de confirmar. O nome abaixo será aplicado ao documento.</CardDescription>
        </div>
      </CardHeader>

      <div className="border-b border-line bg-primary-soft/40 px-5 py-4">
        <p className="text-xs font-medium text-fg-muted">Nome final do documento</p>
        <div className="mt-1.5 flex flex-wrap items-center gap-3">
          <p className="flex min-w-0 flex-1 items-start gap-2 font-mono text-sm font-semibold text-fg">
            <FileText className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
            <span className="break-all">{previa.nomeFinal}</span>
          </p>
          <Button variant="secondary" size="sm" onClick={() => copiar(previa.nomeFinal)}>
            {copiado ? <Check /> : <Copy />}
            {copiado ? 'Copiado' : 'Copiar'}
          </Button>
        </div>
        <p className="mt-2 flex items-center gap-2 font-mono text-[13px] text-fg-muted">
          <FolderOpen className="size-4 shrink-0" aria-hidden="true" />
          {previa.pastaDestino}
        </p>
      </div>

      <div className="divide-y divide-line">
        <Grupo titulo="Documento">
          <Item rotulo="Documento original">
            <span className="break-all">{arquivo.name}</span>
          </Item>
          <Item rotulo="Tamanho">{formatarTamanho(arquivo.size)}</Item>
        </Grupo>

        <Grupo titulo="Nota fiscal">
          <Item rotulo="Número da NF" destaque>
            {valores.numeroNf}
          </Item>
          <Item rotulo="Fornecedor">
            {valores.fornecedor} <span className="font-mono text-xs font-normal text-fg-muted">({previa.nomePadronizado})</span>
          </Item>
          <Item rotulo="CNPJ do emitente" destaque>
            {valores.cnpjEmitente}
          </Item>
          <Item rotulo="Data de emissão">{valores.dataEmissao}</Item>
        </Grupo>

        <Grupo titulo="Classificação">
          <Item rotulo="Filial">
            {valores.filial}
            {filial && <span className="font-normal text-fg-muted"> — {filial.nome}</span>}
          </Item>
          <Item rotulo="Departamento">
            <span className="inline-flex items-center gap-1.5">
              <DepartamentoTag sigla={valores.departamento} />
              <span className="font-normal text-fg-muted">— {departamento?.nome}</span>
            </span>
          </Item>
          <Item rotulo="Tipo de referência">
            {referencia.sigla} — {referencia.nome}
          </Item>
          <Item rotulo={referencia.rotuloNumero} destaque>
            {valores.numeroReferencia}
          </Item>
          <Item rotulo="Forma de pagamento">
            {pagamento.sigla} — {pagamento.nome}
          </Item>
          <Item rotulo="Vencimento">
            {valores.vencimento}
            <span className="font-normal text-fg-muted"> · {descreverVencimento(brParaIso(valores.vencimento))}</span>
          </Item>
        </Grupo>
      </div>

      {exigeConferencia && (
        <div className="space-y-3 border-t border-line px-5 py-4">
          <p className="flex items-start gap-2 text-[13px] text-fg-muted">
            <ScanText className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
            <span>
              Parte dos dados foi preenchida automaticamente (leitura do {leitura.origem.toUpperCase()} e histórico do
              fornecedor). A responsabilidade pela classificação continua sendo de quem confirma.
            </span>
          </p>
          {divergencias.map((texto) => (
            <p key={texto} role="alert" className="flex items-start gap-2 text-[13px] font-medium text-danger-fg">
              <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              {texto}
            </p>
          ))}
          <label className="flex cursor-pointer items-start gap-2.5 rounded-md border border-line bg-surface px-3.5 py-3 text-[13px] font-medium text-fg has-[:checked]:border-primary/40 has-[:checked]:bg-primary-soft/40">
            <input
              type="checkbox"
              checked={conferido}
              onChange={(event) => nota.setConferido(event.target.checked)}
              className="mt-0.5 size-4 shrink-0 accent-[var(--primary)]"
            />
            Conferi os dados preenchidos automaticamente com o documento original.
          </label>
        </div>
      )}

      <div className="flex flex-col gap-3 border-t border-line bg-surface-muted/40 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="flex items-start gap-1.5 text-xs text-fg-muted sm:max-w-sm">
          <Info className="mt-px size-3.5 shrink-0" aria-hidden="true" />
          O processamento é simulado: o documento será registrado no sistema, sem mover arquivos do computador.
        </p>
        <div className="flex flex-col-reverse gap-2 sm:flex-row">
          <Button variant="secondary" onClick={nota.voltarParaDados} disabled={processando}>
            <ArrowLeft />
            Voltar para edição
          </Button>
          <Button
            onClick={nota.confirmarProcessamento}
            loading={processando}
            disabled={exigeConferencia && !conferido}
          >
            {!processando && <CheckCheck />}
            {processando ? 'Processando…' : 'Confirmar processamento'}
          </Button>
        </div>
      </div>
    </Card>
  )
}
