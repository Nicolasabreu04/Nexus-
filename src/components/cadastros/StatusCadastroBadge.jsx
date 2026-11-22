import { Badge } from '../ui/Badge.jsx'

/** Situação de um cadastro (filial, fornecedor). */
export function StatusCadastroBadge({ ativo, feminino = false }) {
  return (
    <Badge tone={ativo ? 'success' : 'neutral'} dot>
      {ativo ? (feminino ? 'Ativa' : 'Ativo') : feminino ? 'Inativa' : 'Inativo'}
    </Badge>
  )
}
