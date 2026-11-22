import { useState } from 'react'
import { toast } from 'sonner'
import { Button } from '../../components/ui/Button.jsx'
import { Field } from '../../components/ui/Field.jsx'
import { Modal } from '../../components/ui/Modal.jsx'
import { controlClasses } from '../../components/ui/control-styles.js'
import { inconsistenciaSchema } from '../../schemas/classificacaoSchema.js'
import { ErroDeNegocio } from '../../services/api/erros.js'
import { cn } from '../../utils/cn.js'

/** Sugestões frequentes, para agilizar o registro. */
const SUGESTOES = [
  'Número da ordem de compra não informado',
  'CNPJ do destinatário não corresponde à filial',
  'Data de vencimento ilegível no documento',
  'Valor divergente do pedido de compra',
]

function Formulario({ onConfirmar, onCancelar }) {
  const [observacao, setObservacao] = useState('')
  const [erro, setErro] = useState(null)
  const [enviando, setEnviando] = useState(false)

  async function enviar(event) {
    event.preventDefault()
    const validacao = inconsistenciaSchema.safeParse({ observacao })
    if (!validacao.success) return setErro(validacao.error.issues[0].message)
    setEnviando(true)
    try {
      await onConfirmar(validacao.data.observacao)
    } catch (e) {
      toast.error('Não foi possível registrar a inconsistência', {
        description: e instanceof ErroDeNegocio ? e.message : 'Tente novamente.',
      })
    } finally {
      setEnviando(false)
    }
  }

  return (
    <form noValidate onSubmit={enviar} className="space-y-3 pb-1">
      <Field label="O que está errado ou faltando?" htmlFor="observacao" error={erro} required>
        <textarea
          id="observacao"
          rows={3}
          maxLength={200}
          value={observacao}
          onChange={(event) => {
            setObservacao(event.target.value)
            setErro(null)
          }}
          aria-invalid={Boolean(erro) || undefined}
          aria-describedby="observacao-msg"
          className={cn(controlClasses, 'h-auto py-2')}
        />
      </Field>
      <div className="flex flex-wrap gap-1.5">
        {SUGESTOES.map((texto) => (
          <button
            key={texto}
            type="button"
            onClick={() => {
              setObservacao(texto)
              setErro(null)
            }}
            className="rounded-full border border-line px-2.5 py-1 text-xs text-fg-muted transition-colors hover:border-line-strong hover:text-fg"
          >
            {texto}
          </button>
        ))}
      </div>
      <div className="-mx-5 flex justify-end gap-2 border-t border-line px-5 pt-4">
        <Button variant="secondary" onClick={onCancelar} disabled={enviando}>
          Cancelar
        </Button>
        <Button type="submit" variant="danger" loading={enviando}>
          Registrar inconsistência
        </Button>
      </div>
    </form>
  )
}

/** Registro de inconsistência: o documento fica marcado até ser corrigido e classificado. */
export function InconsistenciaDocumento({ documento, onConfirmar, onFechar }) {
  return (
    <Modal
      open={Boolean(documento)}
      onClose={onFechar}
      size="md"
      title={documento ? `Registrar inconsistência na NF ${documento.numeroNf}` : ''}
      description="A nota ficará marcada como 'Com inconsistência' até ser corrigida. O registro entra no histórico."
    >
      {documento && <Formulario onConfirmar={onConfirmar} onCancelar={onFechar} />}
    </Modal>
  )
}
