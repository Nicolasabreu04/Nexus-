import { RESULTADOS } from '../../models/eventos.js'
import { Badge } from '../ui/Badge.jsx'

/** Resultado de uma operação do histórico (cor + texto). */
export function ResultadoBadge({ resultado }) {
  const info = RESULTADOS[resultado] ?? { rotulo: resultado, tom: 'neutral' }
  return (
    <Badge tone={info.tom} dot>
      {info.rotulo}
    </Badge>
  )
}
