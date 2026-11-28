import { History, ScanText, Truck } from 'lucide-react'
import { cn } from '../../utils/cn.js'

const ORIGENS = {
  documento: {
    icone: ScanText,
    rotulo: (formato) => `Lido do ${formato?.toUpperCase() ?? 'documento'}`,
    titulo: 'Valor extraído automaticamente do documento. Confira antes de continuar.',
    destaque: true,
  },
  cadastro: {
    icone: Truck,
    rotulo: () => 'Contrato do cadastro',
    titulo: 'Número do contrato cadastrado no fornecedor (tela Fornecedores). Confira antes de continuar.',
    destaque: true,
  },
  historico: {
    icone: History,
    rotulo: () => 'Sugerido pelo histórico',
    titulo: 'Sugestão baseada nas notas anteriores deste fornecedor. Confira antes de continuar.',
    destaque: false,
  },
}

/**
 * Indica de onde veio o valor de um campo preenchido automaticamente.
 * Some assim que o usuário altera o valor.
 *
 * @param {'documento'|'cadastro'|'historico'|undefined} origem
 * @param {'xml'|'pdf'} formato  Formato do documento lido (para o texto "Lido do XML").
 */
export function OrigemBadge({ origem, formato }) {
  const config = ORIGENS[origem]
  if (!config) return null
  const Icone = config.icone

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 whitespace-nowrap rounded-full px-1.5 py-px text-[11px] font-medium ring-1 ring-inset',
        config.destaque ? 'bg-primary-soft text-primary ring-primary/20' : 'bg-surface-muted text-fg-muted ring-line',
      )}
      title={config.titulo}
    >
      <Icone className="size-3" aria-hidden="true" />
      {config.rotulo(formato)}
    </span>
  )
}
