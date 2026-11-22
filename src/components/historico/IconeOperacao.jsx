import { ClipboardList, FileCheck2, Inbox, ScanText, ShieldAlert } from 'lucide-react'
import { cn } from '../../utils/cn.js'

const ICONES = {
  recebimento: Inbox,
  leitura_automatica: ScanText,
  validacao: ShieldAlert,
  envio_conferencia: ClipboardList,
  classificacao: FileCheck2,
}

const TONS = {
  sucesso: 'bg-success-soft text-success-fg ring-success/20',
  pendente: 'bg-warning-soft text-warning-fg ring-warning/25',
  falha: 'bg-danger-soft text-danger-fg ring-danger/20',
}

/** Ícone circular da operação, colorido pelo resultado (o texto do resultado aparece ao lado). */
export function IconeOperacao({ operacao, resultado, size = 'md', className }) {
  const Icone = ICONES[operacao] ?? Inbox
  return (
    <span
      className={cn(
        'grid shrink-0 place-items-center rounded-full ring-1 ring-inset',
        size === 'sm' ? 'size-6' : 'size-8',
        TONS[resultado] ?? 'bg-surface-muted text-fg-muted ring-line',
        className,
      )}
      aria-hidden="true"
    >
      <Icone className={size === 'sm' ? 'size-3.5' : 'size-4'} />
    </span>
  )
}
