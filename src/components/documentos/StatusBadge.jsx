import { STATUS_DOCUMENTO } from '../../models/status.js'
import { Badge } from '../ui/Badge.jsx'

/** Selo do status de um documento fiscal (cor + ponto + texto, nunca só cor). */
export function StatusBadge({ status }) {
  const info = STATUS_DOCUMENTO[status] ?? { rotulo: status, tom: 'neutral' }
  return (
    <Badge tone={info.tom} dot>
      {info.rotulo}
    </Badge>
  )
}
