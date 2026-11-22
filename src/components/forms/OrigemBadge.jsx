import { History, ScanText } from 'lucide-react'
import { cn } from '../../utils/cn.js'

/**
 * Indica de onde veio o valor de um campo preenchido automaticamente.
 * Some assim que o usuário altera o valor.
 *
 * @param {'documento'|'historico'|undefined} origem
 * @param {'xml'|'pdf'} formato  Formato do documento lido (para o texto "Lido do XML").
 */
export function OrigemBadge({ origem, formato }) {
  if (!origem) return null
  const documento = origem === 'documento'
  const Icone = documento ? ScanText : History

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 whitespace-nowrap rounded-full px-1.5 py-px text-[11px] font-medium ring-1 ring-inset',
        documento ? 'bg-primary-soft text-primary ring-primary/20' : 'bg-surface-muted text-fg-muted ring-line',
      )}
      title={
        documento
          ? 'Valor extraído automaticamente do documento. Confira antes de continuar.'
          : 'Sugestão baseada nas notas anteriores deste fornecedor. Confira antes de continuar.'
      }
    >
      <Icone className="size-3" aria-hidden="true" />
      {documento ? `Lido do ${formato?.toUpperCase() ?? 'documento'}` : 'Sugerido pelo histórico'}
    </span>
  )
}
