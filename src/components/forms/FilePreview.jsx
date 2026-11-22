import { CircleCheck, FileCode2, FileText, Trash2 } from 'lucide-react'
import { extensaoDoArquivo } from '../../models/arquivos.js'
import { cn } from '../../utils/cn.js'
import { formatarTamanho } from '../../utils/formatters.js'
import { Button } from '../ui/Button.jsx'

/**
 * Resumo do arquivo selecionado: nome, extensão e tamanho.
 * @param {{ name: string, size: number }} arquivo  Objeto File do navegador.
 * @param {boolean} compacto  Versão em linha única (usada no topo do formulário).
 */
export function FilePreview({ arquivo, onRemover, rotuloRemover = 'Remover arquivo', compacto = false, className }) {
  const extensao = extensaoDoArquivo(arquivo.name)
  const Icone = extensao === 'xml' ? FileCode2 : FileText

  return (
    <div
      className={cn(
        'flex items-center gap-3.5 rounded-lg border border-line bg-surface',
        compacto ? 'px-3.5 py-2.5' : 'p-4',
        className,
      )}
    >
      <span
        className={cn(
          'grid shrink-0 place-items-center rounded-md bg-primary-soft text-primary',
          compacto ? 'size-8' : 'size-11',
        )}
      >
        <Icone className={compacto ? 'size-4' : 'size-5'} aria-hidden="true" />
      </span>

      <div className="min-w-0 flex-1">
        <p className="truncate text-[13px] font-semibold text-fg" title={arquivo.name}>
          {arquivo.name}
        </p>
        <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-fg-muted">
          <span className="rounded bg-surface-muted px-1.5 font-mono font-medium uppercase text-fg">{extensao}</span>
          <span className="tabular-nums">{formatarTamanho(arquivo.size)}</span>
          {!compacto && (
            <span className="inline-flex items-center gap-1 text-success-fg">
              <CircleCheck className="size-3.5" aria-hidden="true" />
              Pronto para classificação
            </span>
          )}
        </p>
      </div>

      {onRemover && (
        <Button variant="ghost" size={compacto ? 'sm' : 'icon'} onClick={onRemover} aria-label={rotuloRemover}>
          {compacto ? rotuloRemover : <Trash2 />}
        </Button>
      )}
    </div>
  )
}
