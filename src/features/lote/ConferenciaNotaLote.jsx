import { zodResolver } from '@hookform/resolvers/zod'
import { CircleAlert } from 'lucide-react'
import { Controller, useForm, useWatch } from 'react-hook-form'
import { CampoTexto } from '../../components/forms/CampoTexto.jsx'
import { OrigemBadge } from '../../components/forms/OrigemBadge.jsx'
import { Button } from '../../components/ui/Button.jsx'
import { DateInput } from '../../components/ui/DateInput.jsx'
import { Field } from '../../components/ui/Field.jsx'
import { Modal } from '../../components/ui/Modal.jsx'
import { SegmentedControl } from '../../components/ui/SegmentedControl.jsx'
import { Select } from '../../components/ui/Select.jsx'
import { DEPARTAMENTOS } from '../../models/departamentos.js'
import { FORMAS_PAGAMENTO, TIPOS_REFERENCIA } from '../../models/referencias.js'
import { notaFiscalSchema } from '../../schemas/notaFiscalSchema.js'
import { mascararCnpj, somenteDigitos } from '../../utils/masks.js'

const OPCOES_REFERENCIA = TIPOS_REFERENCIA.map((t) => ({ value: t.sigla, label: `${t.sigla} — ${t.nome}` }))
const OPCOES_PAGAMENTO = FORMAS_PAGAMENTO.map((p) => ({ value: p.sigla, label: `${p.sigla} — ${p.nome}` }))

function CampoData({ control, name, label, acessorio }) {
  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => (
        <Field label={label} htmlFor={`lote-${name}`} error={fieldState.error?.message} acessorio={acessorio} required>
          <DateInput
            id={`lote-${name}`}
            name={field.name}
            ref={field.ref}
            value={field.value}
            onChange={field.onChange}
            onBlur={field.onBlur}
            invalid={Boolean(fieldState.error)}
            aria-describedby={`lote-${name}-msg`}
          />
        </Field>
      )}
    />
  )
}

function CampoSelect({ control, name, label, placeholder, acessorio, children }) {
  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => (
        <Field label={label} htmlFor={`lote-${name}`} error={fieldState.error?.message} acessorio={acessorio} required>
          <Select
            id={`lote-${name}`}
            {...field}
            invalid={Boolean(fieldState.error)}
            aria-describedby={`lote-${name}-msg`}
            placeholder={placeholder}
          >
            {children}
          </Select>
        </Field>
      )}
    />
  )
}

function Formulario({ situacao, filiais, fornecedores, onSalvar }) {
  const { item, duplicidade } = situacao
  const form = useForm({ resolver: zodResolver(notaFiscalSchema), mode: 'all', defaultValues: item.valores })
  const { control } = form
  const valores = useWatch({ control })
  const tipoReferencia = TIPOS_REFERENCIA.find((t) => t.sigla === valores.tipoReferencia) ?? TIPOS_REFERENCIA[0]
  // O selo some quando o usuário altera o valor lido/sugerido.
  const marca = (campo) => {
    const origem = item.origens[campo]
    return origem && valores[campo] === origem.valor ? (
      <OrigemBadge origem={origem.origem} formato={item.leitura?.origem} />
    ) : null
  }

  return (
    <form id="form-nota-lote" noValidate onSubmit={form.handleSubmit(onSalvar)} className="space-y-5 pb-1">
      {(duplicidade || item.leitura?.avisos?.length > 0) && (
        <div className="space-y-1.5">
          {duplicidade && (
            <p className="flex items-start gap-2 rounded-md bg-danger-soft px-3 py-2 text-xs text-danger-fg">
              <CircleAlert className="mt-px size-3.5 shrink-0" aria-hidden="true" />
              {duplicidade}
            </p>
          )}
          {item.leitura?.avisos?.map((aviso) => (
            <p key={aviso} className="flex items-start gap-2 rounded-md bg-warning-soft px-3 py-2 text-xs text-warning-fg">
              <CircleAlert className="mt-px size-3.5 shrink-0" aria-hidden="true" />
              {aviso}
            </p>
          ))}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <CampoTexto
          control={control}
          name="cnpjEmitente"
          label="CNPJ do emitente"
          placeholder="00.000.000/0000-00"
          autoComplete="off"
          transform={mascararCnpj}
          acessorio={marca('cnpjEmitente')}
          required
        />
        <CampoTexto
          control={control}
          name="numeroNf"
          label="Número da NF"
          inputMode="numeric"
          maxLength={9}
          transform={somenteDigitos}
          acessorio={marca('numeroNf')}
          required
        />
        <CampoTexto
          control={control}
          name="fornecedor"
          label="Fornecedor"
          list="lote-fornecedores"
          autoComplete="off"
          acessorio={marca('fornecedor')}
          required
        />
        <datalist id="lote-fornecedores">
          {fornecedores?.filter((f) => f.ativo).map((f) => <option key={f.id} value={f.nome} />)}
        </datalist>
        <CampoData control={control} name="dataEmissao" label="Data de emissão" acessorio={marca('dataEmissao')} />
        <CampoTexto
          control={control}
          name="cnpjDestinatario"
          label="CNPJ do destinatário"
          placeholder="Opcional"
          autoComplete="off"
          transform={mascararCnpj}
          acessorio={marca('cnpjDestinatario')}
        />
        <CampoSelect control={control} name="filial" label="Filial" placeholder="Selecione" acessorio={marca('filial')}>
          {filiais
            ?.filter((f) => f.ativa)
            .map((f) => (
              <option key={f.id} value={f.sigla}>
                {f.sigla} — {f.nome}
              </option>
            ))}
        </CampoSelect>
        <CampoSelect
          control={control}
          name="departamento"
          label="Departamento"
          placeholder="Selecione"
          acessorio={marca('departamento')}
        >
          {DEPARTAMENTOS.map((d) => (
            <option key={d.sigla} value={d.sigla}>
              {d.sigla} — {d.nome}
            </option>
          ))}
        </CampoSelect>
        <CampoData control={control} name="vencimento" label="Vencimento" acessorio={marca('vencimento')} />
        <Controller
          control={control}
          name="tipoReferencia"
          render={({ field }) => (
            <Field label="Tipo de referência" acessorio={marca('tipoReferencia')} required>
              <SegmentedControl
                aria-label="Tipo de referência"
                options={OPCOES_REFERENCIA}
                value={field.value}
                onChange={field.onChange}
                className="flex w-full"
              />
            </Field>
          )}
        />
        <CampoTexto
          control={control}
          name="numeroReferencia"
          label={tipoReferencia.rotuloNumero}
          placeholder={`Ex.: ${tipoReferencia.exemplo}`}
          inputMode="numeric"
          maxLength={12}
          transform={somenteDigitos}
          acessorio={marca('numeroReferencia')}
          hint={
            item.origens.numeroReferencia ? null : 'Sem contrato cadastrado no fornecedor: digite a OC ou o contrato.'
          }
          required
        />
        <Controller
          control={control}
          name="pagamento"
          render={({ field, fieldState }) => (
            <Field
              label="Pagamento"
              error={fieldState.error?.message}
              acessorio={marca('pagamento')}
              required
              className="sm:col-span-2"
            >
              <SegmentedControl
                aria-label="Forma de pagamento"
                options={OPCOES_PAGAMENTO}
                value={field.value}
                onChange={field.onChange}
                className="flex w-full"
              />
            </Field>
          )}
        />
      </div>
    </form>
  )
}

/** Conferência e correção de uma nota do lote. */
export function ConferenciaNotaLote({ situacao, filiais, fornecedores, onSalvar, onFechar }) {
  return (
    <Modal
      open={Boolean(situacao)}
      onClose={onFechar}
      size="lg"
      title={situacao ? situacao.item.arquivo.name : ''}
      description="Confira os dados com o documento original. Os campos com selo foram preenchidos automaticamente."
      footer={
        <>
          <Button variant="secondary" onClick={onFechar}>
            Cancelar
          </Button>
          <Button type="submit" form="form-nota-lote">
            Salvar conferência
          </Button>
        </>
      }
    >
      {situacao && (
        <Formulario
          key={situacao.item.id}
          situacao={situacao}
          filiais={filiais}
          fornecedores={fornecedores}
          onSalvar={(valores) => onSalvar(situacao.item.id, valores)}
        />
      )}
    </Modal>
  )
}
