import { cn } from '../../utils/cn.js'
import { controlClasses } from './control-styles.js'

/** Campo de texto base. `invalid` aplica o estado visual de erro. */
export function Input({ invalid = false, className, ...props }) {
  return <input aria-invalid={invalid || undefined} className={cn(controlClasses, className)} {...props} />
}
