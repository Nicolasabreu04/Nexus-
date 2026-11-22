import { zodResolver } from '@hookform/resolvers/zod'
import { CircleAlert, FileText, FolderOpen } from 'lucide-react'
import { Controller, useForm, useWatch } from 'react-hook-form'
import { toast } from 'sonner'
import { CampoTexto } from '../../components/forms/CampoTexto.jsx'
import { Button } from '../../components/ui/Button.jsx'
import { DateInput } from '../../components/ui/DateInput.jsx'
import { Field } from '../../components/ui/Field.jsx'
import { Modal } from '../../components/ui/Modal.jsx'
import { SegmentedControl } from '../../components/ui/SegmentedControl.jsx'
import { Select } from '../../components/ui/Select.jsx'
import { useServico } from '../../hooks/useServico.js'
import { DEPARTAMENTOS } from '../../models/departamentos.js'
import { FORMAS_PAGAMENTO, TIPOS_REFERENCIA } from '../../models/referencias.js'
import { classificacaoSchema, paraDadosDeClassificacao } from '../../schemas/classificacaoSchema.js'
import { ErroDeNegocio } from '../../services/api/erros.js'
import { obterModeloNomenclatura } from '../../services/nomenclaturaService.js'
import { isoParaBr } from '../../utils/datas.js'
import { somenteDigitos } from '../../utils/masks.js'
import { juntarSegmentos, montarPastaDestino, montarSegmentosNomenclatura } from '../../utils/nomenclatura.js'

const OPCOES_DEPARTAMENTO = DEPARTAMENTOS.map((d) => ({ value: d.sigla, label: d.sigla }))
const OPCOES_REFERENCIA = TIPOS_REFERENCIA.map((t) => ({ value: t.sigla, label: `${t.sigla} — ${t.nome}` }))
const OPCOES_PAGAMENTO = FORMAS_PAGAMENTO.map((p) => ({ value: p.sigla, label: `${p.sigla} — ${p.nome}` }))

/** Campo com SegmentedControl ligado ao formulário. */
function CampoOpcoes({ control, name, label, options }) {
  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => (
        <Field label={label} error={fieldState.error?.message} required>
          <SegmentedControl aria-label={label} options={options} value={field.value} onChange={field.onChange} className="flex w-full" />
        </Field>
      )}
    />
  )
}

function Formulario({ documento, filiais, onConfirmar, onCancelar }) {
  const layout = useServico(obterModeloNomenclatura, { recarregarQuando: ['nomenclatura'] })
  const form = useForm({
    resolver: zodResolver(classificacaoSchema),
    mode: 'onTouched',
    defaultValues: {
      filial: documento.filial ?? '',
      departamento: documento.departamento ?? '',
      tipoReferencia: documento.tipoReferencia ?? 'OC',
      numeroReferencia: documento.numeroReferencia ?? '',
      pagamento: documento.pagamento ?? '',
      vencimento: isoParaBr(documento.vencimento),
    },
  })
  const { control, formState } = form
  const valores = useWatch({ control })
  const referencia = TIPOS_REFERENCIA.find((t) => t.sigla === valores.tipoReferencia) ?? TIPOS_REFERENCIA[0]

  // Prévia do nome com o layout vigente (partes incompletas aparecem como molde).
  const dados = { ...documento, ...paraDadosDeClassificacao(valores) }
  const segmentos = layout.dados ? montarSegmentosNomenclatura(dados, layout.dados) : []
  const previa = layout.dados ? juntarSegmentos(segmentos, documento.arquivoOriginal?.extensao ?? 'pdf', layout.dados) : '…'

  async function enviar(valoresValidos) {
    try {
      await onConfirmar(paraDadosDeClassificacao(valoresValidos))
    } catch (erro) {
      toast.error('Não foi possível classificar o documento', {
        description: erro instanceof ErroDeNegocio ? erro.message : 'Tente novamente.',
      })
    }
  }

  return (
    <form noValidate onSubmit={form.handleSubmit(enviar)} className="space-y-4 pb-1">
      {documento.observacao && (
        <p className="flex items-start gap-2 rounded-lg bg-danger-soft p-3 text-[13px] font-medium text-danger-fg">
          <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          {documento.observacao}
        </p>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <Controller
          control={control}
          name="filial"
          render={({ field, fieldState }) => (
            <Field label="Filial de destino" htmlFor="conf-filial" error={fieldState.error?.message} required>
              <Select id="conf-filial" {...field} invalid={Boolean(fieldState.error)} placeholder="Selecione a filial">
                {filiais.map((f) => (
                  <option key={f.valor} value={f.valor}>
                    {f.rotulo}
                  </option>
                ))}
              </Select>
            </Field>
          )}
        />
        <CampoOpcoes control={control} name="departamento" label="Departamento" options={OPCOES_DEPARTAMENTO} />
        <CampoOpcoes control={control} name="tipoReferencia" label="Tipo de referência" options={OPCOES_REFERENCIA} />
        <CampoTexto
          control={control}
          name="numeroReferencia"
          label={referencia.rotuloNumero}
          placeholder={`Ex.: ${referencia.exemplo}`}
          inputMode="numeric"
          maxLength={12}
          transform={somenteDigitos}
          required
        />
        <CampoOpcoes control={control} name="pagamento" label="Forma de pagamento" options={OPCOES_PAGAMENTO} />
        <Controller
          control={control}
          name="vencimento"
          render={({ field, fieldState }) => (
            <Field label="Vencimento" htmlFor="conf-vencimento" error={fieldState.error?.message} required>
              <DateInput
                id="conf-vencimento"
                value={field.value}
                onChange={field.onChange}
                onBlur={field.onBlur}
                invalid={Boolean(fieldState.error)}
              />
            </Field>
          )}
        />
      </div>

      <div className="rounded-lg border border-primary/30 bg-primary-soft/40 px-3.5 py-3">
        <p className="text-xs font-medium text-fg-muted">Nome final (layout vigente)</p>
        <p className="mt-1 flex items-start gap-2 break-all font-mono text-[13px] font-semibold text-fg">
          <FileText className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
          {previa}
        </p>
        <p className="mt-1 flex items-center gap-2 font-mono text-xs text-fg-muted">
          <FolderOpen className="size-3.5 shrink-0" aria-hidden="true" />
          {montarPastaDestino(dados)}
        </p>
      </div>

      <div className="-mx-5 flex flex-col-reverse gap-2 border-t border-line px-5 pt-4 sm:flex-row sm:justify-end">
        <Button variant="secondary" onClick={onCancelar} disabled={formState.isSubmitting}>
          Cancelar
        </Button>
        <Button type="submit" loading={formState.isSubmitting} disabled={!layout.dados}>
          Aprovar e organizar
        </Button>
      </div>
    </form>
  )
}

/** Conferência de um documento em aberto: completa a classificação e o marca como processado. */
export function ConferenciaDocumento({ documento, filiais, onConfirmar, onFechar }) {
  return (
    <Modal
      open={Boolean(documento)}
      onClose={onFechar}
      size="lg"
      title={documento ? `Conferir NF ${documento.numeroNf}` : ''}
      description="Confira os dados com o documento original. Ao aprovar, a nota é renomeada e organizada."
    >
      {documento && <Formulario documento={documento} filiais={filiais} onConfirmar={onConfirmar} onCancelar={onFechar} />}
    </Modal>
  )
}
