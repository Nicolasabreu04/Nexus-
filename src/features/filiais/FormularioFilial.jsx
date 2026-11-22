import { zodResolver } from '@hookform/resolvers/zod'
import { FolderOpen, Lock } from 'lucide-react'
import { Controller, useForm, useWatch } from 'react-hook-form'
import { toast } from 'sonner'
import { CampoTexto } from '../../components/forms/CampoTexto.jsx'
import { Field } from '../../components/ui/Field.jsx'
import { Select } from '../../components/ui/Select.jsx'
import { UFS } from '../../models/ufs.js'
import { VALORES_INICIAIS_FILIAL, filialSchema } from '../../schemas/cadastrosSchema.js'
import { exibirErroNoCampo } from '../../utils/formularios.js'
import { mascararCnpj } from '../../utils/masks.js'

const mascararSigla = (valor) => valor.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6)

/**
 * Formulário de filial (criação e edição). Fica dentro de ModalFormulario,
 * que envia o formulário pelo id.
 */
export function FormularioFilial({ id, filial, onSalvar }) {
  const siglaBloqueada = filial?.totalDocumentos > 0

  const form = useForm({
    resolver: zodResolver(filialSchema),
    mode: 'onTouched',
    defaultValues: filial
      ? {
          nome: filial.nome,
          sigla: filial.sigla,
          cnpj: filial.cnpj ? mascararCnpj(filial.cnpj) : '',
          cidade: filial.cidade,
          uf: filial.uf,
        }
      : VALORES_INICIAIS_FILIAL,
  })
  const { control } = form
  const sigla = useWatch({ control, name: 'sigla' })

  async function enviar(valores) {
    try {
      await onSalvar(valores)
    } catch (erro) {
      if (!exibirErroNoCampo(form, erro)) toast.error('Não foi possível salvar a filial', { description: 'Tente novamente.' })
    }
  }

  return (
    <form id={id} noValidate onSubmit={form.handleSubmit(enviar)} className="space-y-4 pb-1">
      <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_9rem]">
        <CampoTexto control={control} name="nome" label="Nome da filial" placeholder="Ex.: Salvador" autoComplete="off" required />
        <CampoTexto
          control={control}
          name="sigla"
          label="Sigla"
          placeholder="Ex.: SSA"
          autoComplete="off"
          transform={mascararSigla}
          disabled={siglaBloqueada}
          className="font-mono uppercase"
          required
        />
      </div>

      {siglaBloqueada && (
        <p className="-mt-2 flex items-start gap-1.5 text-xs text-fg-muted">
          <Lock className="mt-px size-3.5 shrink-0" aria-hidden="true" />
          A sigla não pode ser alterada: {filial.totalDocumentos} documentos já usam {filial.sigla} no nome e na pasta de destino.
        </p>
      )}

      <CampoTexto
        control={control}
        name="cnpj"
        label="CNPJ"
        placeholder="00.000.000/0000-00"
        autoComplete="off"
        transform={mascararCnpj}
        hint="Opcional. Com o CNPJ, a Nova Nota Fiscal identifica esta filial automaticamente pelo CNPJ do destinatário."
      />

      <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_14rem]">
        <CampoTexto control={control} name="cidade" label="Cidade" placeholder="Ex.: Salvador" autoComplete="off" required />
        <Controller
          control={control}
          name="uf"
          render={({ field, fieldState }) => (
            <Field label="Estado" htmlFor="uf" error={fieldState.error?.message} required>
              <Select id="uf" {...field} invalid={Boolean(fieldState.error)} aria-describedby="uf-msg" placeholder="Selecione">
                {UFS.map((uf) => (
                  <option key={uf.sigla} value={uf.sigla}>
                    {uf.sigla} — {uf.nome}
                  </option>
                ))}
              </Select>
            </Field>
          )}
        />
      </div>

      <div className="rounded-lg bg-surface-muted px-3.5 py-3 text-xs text-fg-muted">
        <p className="font-medium text-fg">Como a sigla aparece no sistema</p>
        <p className="mt-1 break-all font-mono">
          <span className="font-semibold text-primary">{sigla || 'SIGLA'}</span>-NF123456-FORNECEDOR-ADM-OC987654-BB-30.11.2026.pdf
        </p>
        <p className="mt-0.5 flex items-center gap-1.5 font-mono">
          <FolderOpen className="size-3.5 shrink-0" aria-hidden="true" />
          /DOCUMENTOS/ADM/<span className="font-semibold text-primary">{sigla || 'SIGLA'}</span>/
        </p>
      </div>
    </form>
  )
}
