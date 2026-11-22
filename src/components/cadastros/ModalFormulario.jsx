import { Button } from '../ui/Button.jsx'
import { Modal } from '../ui/Modal.jsx'

/**
 * Modal de criação/edição. O formulário (children) deve ter id={formId}:
 * o botão de salvar, no rodapé, envia esse formulário.
 */
export function ModalFormulario({ aberto, titulo, descricao, formId, salvando, rotuloSalvar = 'Salvar', onFechar, children }) {
  return (
    <Modal
      open={aberto}
      onClose={onFechar}
      title={titulo}
      description={descricao}
      size="lg"
      footer={
        <>
          <Button variant="secondary" onClick={onFechar} disabled={salvando}>
            Cancelar
          </Button>
          <Button type="submit" form={formId} loading={salvando}>
            {salvando ? 'Salvando…' : rotuloSalvar}
          </Button>
        </>
      }
    >
      {children}
    </Modal>
  )
}
