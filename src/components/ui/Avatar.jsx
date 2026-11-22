import { cn } from '../../utils/cn.js'

const sizes = {
  sm: 'size-7 text-[11px]',
  md: 'size-8 text-xs',
}

function iniciais(nome = '') {
  const partes = nome.trim().split(/\s+/).filter(Boolean)
  if (partes.length === 0) return '?'
  const primeira = partes[0][0]
  const ultima = partes.length > 1 ? partes.at(-1)[0] : ''
  return (primeira + ultima).toUpperCase()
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
