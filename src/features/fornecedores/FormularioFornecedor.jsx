import { useEffect } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { Lock } from 'lucide-react'
import { useForm, useWatch } from 'react-hook-form'
import { toast } from 'sonner'
import { CampoTexto } from '../../components/forms/CampoTexto.jsx'
import { VALORES_INICIAIS_FORNECEDOR, fornecedorSchema } from '../../schemas/cadastrosSchema.js'
import { exibirErroNoCampo } from '../../utils/formularios.js'
import { mascararCnpj, somenteDigitos } from '../../utils/masks.js'
import { normalizarSegmento } from '../../utils/nomenclatura.js'

const mascararNomePadronizado = (valor) => normalizarSegmento(valor).slice(0, 20)

/** Sugestão de nome padronizado: a primeira palavra do nome ('Fraport Brasil S.A.' → 'FRAPORT'). */
const sugerirNomePadronizado = (nome) => mascararNomePadronizado(nome.trim().split(/\s+/)[0] ?? '')

/**
 * Formulário de fornecedor (criação e edição).
 *
 * @param {object|null} fornecedor       Em edição, o fornecedor atual.
 * @param {object|null} valoresIniciais  Em criação, dados pré-preenchidos (ex.: fornecedor sem cadastro).
 */
export function FormularioFornecedor({ id, fornecedor, valoresIniciais, onSalvar }) {
  const nomeBloqueado = fornecedor?.totalDocumentos > 0
  const sugestaoAutomatica = !fornecedor && !valoresIniciais?.nomePadronizado

  const form = useForm({
    resolver: zodResolver(fornecedorSchema),
    mode: 'onTouched',
    defaultValues: fornecedor
      ? {
          nome: fornecedor.nome,
          nomePadronizado: fornecedor.nomePadronizado,
          cnpj: fornecedor.cnpj ? mascararCnpj(fornecedor.cnpj) : '',
          numeroContrato: fornecedor.numeroContrato ?? '',
        }
      : { ...VALORES_INICIAIS_FORNECEDOR, ...valoresIniciais },
  })
  const { control } = form
  const nome = useWatch({ control, name: 'nome' })
  const nomePadronizado = useWatch({ control, name: 'nomePadronizado' })
  const numeroContrato = useWatch({ control, name: 'numeroContrato' })

  // Enquanto o usuário não editar o nome padronizado, ele acompanha o nome digitado.
  useEffect(() => {
    if (sugestaoAutomatica && !form.getFieldState('nomePadronizado').isDirty) {
      form.setValue('nomePadronizado', sugerirNomePadronizado(nome))
    }
  }, [nome, sugestaoAutomatica, form])

  async function enviar(valores) {
    try {
      await onSalvar(valores)
    } catch (erro) {
      if (!exibirErroNoCampo(form, erro)) toast.error('Não foi possível salvar o fornecedor', { description: 'Tente novamente.' })
    }
  }

  return (
    <form id={id} noValidate onSubmit={form.handleSubmit(enviar)} className="space-y-4 pb-1">
      <CampoTexto
        control={control}
        name="nome"
        label="Nome do fornecedor"
        placeholder="Ex.: Fraport Brasil S.A."
        autoComplete="off"
        hint="Razão social ou nome pelo qual o fornecedor é conhecido."
        required
      />

      <div className="grid gap-4 sm:grid-cols-2">
        <CampoTexto
          control={control}
          name="nomePadronizado"
          label="Nome padronizado"
          placeholder="Ex.: FRAPORT"
          autoComplete="off"
          transform={mascararNomePadronizado}
          disabled={nomeBloqueado}
          className="font-mono uppercase"
          hint={sugestaoAutomatica ? 'Sugerido a partir do nome — ajuste se preferir.' : 'Letras maiúsculas e números, sem espaços.'}
          required
        />
        <CampoTexto
          control={control}
          name="cnpj"
          label="CNPJ"
          placeholder="00.000.000/0000-00"
          autoComplete="off"
          transform={mascararCnpj}
          hint="Opcional. Permite identificar o fornecedor pelo CNPJ do emitente."
        />
      </div>

      <CampoTexto
        control={control}
        name="numeroContrato"
        label="Número do contrato"
        placeholder="Ex.: 12345"
        inputMode="numeric"
        maxLength={12}
        autoComplete="off"
        transform={somenteDigitos}
        className="font-mono"
        hint="Opcional. Preencha se as notas deste fornecedor são cobradas por contrato: o número entra automaticamente como referência (CTT). Sem contrato, a referência fica em branco para ser digitada na conferência."
      />

      {nomeBloqueado && (
        <p className="flex items-start gap-1.5 text-xs text-fg-muted">
          <Lock className="mt-px size-3.5 shrink-0" aria-hidden="true" />
          O nome padronizado não pode ser alterado: {fornecedor.totalDocumentos} documentos já foram nomeados com{' '}
          {fornecedor.nomePadronizado}.
        </p>
      )}

      <div className="rounded-lg bg-surface-muted px-3.5 py-3 text-xs text-fg-muted">
        <p className="font-medium text-fg">Como o fornecedor aparece no nome dos arquivos</p>
        <p className="mt-1 break-all font-mono">
          SSA-NF123456-<span className="font-semibold text-primary">{nomePadronizado || 'FORNECEDOR'}</span>
          -OPE-
          {numeroContrato ? <span className="font-semibold text-primary">CTT{numeroContrato}</span> : 'OC987654'}
          -BB-30.11.2026.pdf
        </p>
      </div>
    </form>
  )
}
