import { Card } from '../ui/Card.jsx'
import { Skeleton } from '../ui/Skeleton.jsx'

/** Exibido enquanto o código de uma página carregada sob demanda é baixado. */
export function PageSkeleton() {
  return (
    <div role="status" aria-label="Carregando página">
      <Skeleton className="h-7 w-52" />
      <Skeleton className="mt-2 h-4 w-80 max-w-full" />
      <Card className="mt-6 p-5">
        <Skeleton className="h-48 w-full" />
      </Card>
    </div>
  )
}
