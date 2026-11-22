import { Button } from '../ui/Button.jsx'
import { Modal } from '../ui/Modal.jsx'

/**
 * Confirmação antes de ativar ou desativar um cadastro.
 *
 * @param {{ titulo: string, ativo: boolean } | null} alvo  O cadastro a alterar (null = fechado).
 * @param {string} efeitoDesativar  O que acontece ao desativar (exibido ao usuário).
 */
export function ConfirmarStatusModal({ alvo, efeitoDesativar, processando, onConfirmar, onCancelar }) {
  const desativar = alvo?.ativo

  return (
    <Modal
      open={Boolean(alvo)}
      onClose={onCancelar}
      size="sm"
      title={alvo ? `${desativar ? 'Desativar' : 'Reativar'} ${alvo.titulo}?` : ''}
      description={
        desativar
          ? `${efeitoDesativar} Os documentos já registrados não são alterados e você pode reativar quando quiser.`
          : 'O cadastro volta a ficar disponível para a classificação de novas notas.'
      }
      footer={
        <>
          <Button variant="secondary" onClick={onCancelar} disabled={processando}>
            Cancelar
          </Button>
          <Button variant={desativar ? 'danger' : 'primary'} onClick={onConfirmar} loading={processando}>
            {desativar ? 'Desativar' : 'Reativar'}
          </Button>
        </>
      }
    />
  )
}
