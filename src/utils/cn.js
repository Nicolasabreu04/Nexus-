import { clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'

/**
 * Combina classes condicionais (clsx) e resolve conflitos do Tailwind (twMerge).
 * Ex.: cn('px-3', isLarge && 'px-5') → 'px-5'
 */
export function cn(...inputs) {
  return twMerge(clsx(inputs))
}
