import { cn } from '../../utils/cn.js'

/**
 * Grupo de opções exclusivas (ex.: OC/CTT, BB/DB, tema).
 * Navegável por setas, como um radiogroup.
 *
 * @param {{ value: string, label: string, icon?: import('react').ComponentType }[]} options
 * @param {string} value
 * @param {(value: string) => void} onChange
 */
export function SegmentedControl({ options, value, onChange, size = 'md', className, ...props }) {
  function handleKeyDown(event) {
    const delta = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key]
    if (!delta) return
    event.preventDefault()

    const current = Math.max(
      0,
      options.findIndex((opt) => opt.value === value),
    )
    const nextIndex = (current + delta + options.length) % options.length
    onChange(options[nextIndex].value)
    event.currentTarget.querySelectorAll('[role="radio"]')[nextIndex]?.focus()
  }

  return (
    <div
      role="radiogroup"
      onKeyDown={handleKeyDown}
      className={cn('inline-flex rounded-md border border-line bg-surface-muted p-0.5', className)}
      {...props}
    >
      {options.map((option) => {
        const active = option.value === value
        const Icon = option.icon
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={active}
            tabIndex={active ? 0 : -1}
            onClick={() => onChange(option.value)}
            className={cn(
              'inline-flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-[5px] px-3 font-medium',
              'transition-[background-color,color,box-shadow] duration-150',
              'focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-primary',
              size === 'sm' ? 'h-7 text-xs' : 'h-8 text-[13px]',
              active ? 'bg-surface text-fg shadow-xs ring-1 ring-line' : 'text-fg-muted hover:text-fg',
            )}
          >
            {Icon && <Icon className="size-3.5" aria-hidden="true" />}
            {option.label}
          </button>
        )
      })}
    </div>
  )
}
