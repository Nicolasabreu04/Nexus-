import { cn } from '../../utils/cn.js'

export function Card({ className, ...props }) {
  return <div className={cn('rounded-lg border border-line bg-surface', className)} {...props} />
}

export function CardHeader({ className, ...props }) {
  return (
    <div
      className={cn('flex items-start justify-between gap-4 border-b border-line px-5 py-4', className)}
      {...props}
    />
  )
}

export function CardTitle({ className, ...props }) {
  return <h3 className={cn('text-sm font-semibold text-fg', className)} {...props} />
}

export function CardDescription({ className, ...props }) {
  return <p className={cn('mt-0.5 text-[13px] text-fg-muted', className)} {...props} />
}

export function CardContent({ className, ...props }) {
  return <div className={cn('p-5', className)} {...props} />
}
