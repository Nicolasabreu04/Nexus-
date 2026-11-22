import { cn } from '../../utils/cn.js'
import { iniciais } from '../../utils/iniciais.js'

const sizes = {
  sm: 'size-7 text-[11px]',
  md: 'size-8 text-xs',
}

/** Avatar com as iniciais do nome (sem foto nesta versão). */
export function Avatar({ nome, size = 'md', className }) {
  return (
    <span
      className={cn(
        'grid shrink-0 select-none place-items-center rounded-full bg-primary-soft font-semibold text-primary ring-1 ring-primary/15',
        sizes[size],
        className,
      )}
      aria-hidden="true"
    >
      {iniciais(nome)}
    </span>
  )
}
