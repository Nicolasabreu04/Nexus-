/** Estilo compartilhado entre Input, Select e demais controles de formulário. */
export const controlClasses = [
  'h-9 w-full rounded-md border border-line bg-surface px-3 text-sm text-fg shadow-xs',
  'placeholder:text-fg-subtle',
  'transition-[border-color,box-shadow] duration-150',
  'hover:border-line-strong',
  'focus:border-primary focus:outline-none focus:ring-3 focus:ring-primary/15',
  'disabled:cursor-not-allowed disabled:bg-surface-muted disabled:text-fg-subtle',
  'aria-invalid:border-danger aria-invalid:focus:ring-danger/15',
].join(' ')
